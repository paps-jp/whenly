// whenly メンテナンス用 Cloudflare Worker
//
// whenly.paps.jp/* に割り当てる。役割は 3 つ。
//   1. 通常はオリジン(Cloudflare Tunnel 経由の Next.js)へそのまま中継する。
//   2. お知らせ(KV の ANNOUNCE)が登録されていれば、作業の前と作業中にページ上部へ予告の帯を出す。
//      お知らせは whenly の管理画面で設定し、Worker が /api/maintenance-notice から取り込んで KV に控える。
//   3. トンネル断などでオリジンが 5xx(502/503/504/52x/530)を返したとき、または FORCE_MAINTENANCE=1 の
//      ときは、whenly と同じ見た目のメンテナンス画面を 503 で返す。お知らせの作業時間内なら、その日時と
//      作業内容を画面に出す。
// お知らせの控えは Cloudflare 側(KV)にあるので、オリジンのサーバーが止まっていても表示される。
// アプリ自身の 500 は本物のエラーなので隠さない。
// 文言とロゴは build.py が生成する generated.js にある。

import { ANNOUNCE, LOGO, MESSAGES } from "./generated.js";

const LOCALES = Object.keys(MESSAGES);
const OUTAGE_STATUSES = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]);

const ANNOUNCE_KEY = "maintenance";
const DAY_MS = 24 * 60 * 60 * 1000;
// 終了時刻を過ぎてもオリジンが止まっているとき、「長引いています」を出し続ける時間。
const OVERRUN_MS = DAY_MS;
// KV を読み直す間隔。同じ isolate の中ではこの間メモリの値を使う。
const CACHE_MS = 30 * 1000;
// オリジンの管理画面で設定したお知らせを返す API と、取り込みを今すぐ行わせるための入口。
const NOTICE_API = "/api/maintenance-notice";
const SYNC_PATH = "/__whenly/notice-sync";
// 取り込みの依頼が届かなかったときのために、この間隔でも自分から取り込む(isolate ごと)。
const SYNC_MS = 5 * 60 * 1000;
const KINDS = ["power", "maintenance", "update", "incident"];

function pickLocale(request) {
  const url = new URL(request.url);
  const seg = url.pathname.split("/")[1];
  if (LOCALES.includes(seg)) return seg;
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)whenly_lang=([a-z]{2})/);
  if (m && LOCALES.includes(m[1])) return m[1];
  const accept = (request.headers.get("Accept-Language") || "").toLowerCase();
  for (const part of accept.split(",")) {
    const tag = part.trim().split(";")[0].split("-")[0];
    if (LOCALES.includes(tag)) return tag;
  }
  return "ja";
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ---- お知らせ ---------------------------------------------------------------

// KV に入れる値(JSON)を検証して、時刻をミリ秒にそろえる。使えない値なら null。
// 管理画面から取り込んだ値:
//   { "enabled": true, "kind": "power", "start": "2026-12-23T00:00:00.000Z", "end": "2026-12-23T03:00:00.000Z" }
// KV を手で書き換えるときは、kind の代わりに作業内容を自由に書ける(文字列 1 つでもよい)。
// announceFrom を入れると、その時刻までは予告を出さない:
//   { "start": "2026-12-23T09:00:00+09:00", "end": "2026-12-23T12:00:00+09:00",
//     "announceFrom": "2026-12-20T00:00:00+09:00", "reason": { "ja": "電源工事", "en": "electrical work" } }
export function parseAnnouncement(raw) {
  if (!raw || typeof raw !== "object" || raw.enabled === false) return null;
  const start = Date.parse(raw.start);
  const end = Date.parse(raw.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  const from = Date.parse(raw.announceFrom);
  let reason = null;
  if (typeof raw.reason === "string" && raw.reason.trim()) reason = { ja: raw.reason.trim() };
  else if (raw.reason && typeof raw.reason === "object") {
    reason = {};
    for (const [k, v] of Object.entries(raw.reason)) {
      if (typeof v === "string" && v.trim()) reason[k] = v.trim();
    }
    if (Object.keys(reason).length === 0) reason = null;
  }
  const kind = KINDS.includes(raw.kind) ? raw.kind : "maintenance";
  return { start, end, from: Number.isFinite(from) ? from : 0, kind, reason };
}

// "before" = 予告期間, "during" = 作業時間内, "after" = 終了後しばらく, null = 何も出さない
export function phaseOf(a, now) {
  if (!a || now < a.from) return null;
  if (now < a.start) return "before";
  if (now < a.end) return "during";
  if (now < a.end + OVERRUN_MS) return "after";
  return null;
}

let cached = { at: 0, value: null };

async function loadAnnouncement(env) {
  if (!env.ANNOUNCE) return null;
  const now = Date.now();
  if (now - cached.at < CACHE_MS) return cached.value;
  let value = cached.value;
  try {
    value = parseAnnouncement(await env.ANNOUNCE.get(ANNOUNCE_KEY, { type: "json", cacheTtl: 60 }));
  } catch {
    // KV が読めないときは前回の値のまま続ける。
  }
  cached = { at: now, value };
  return value;
}

let lastSync = 0;

// オリジンの管理画面で設定されたお知らせを取り込み、KV の控えを更新する。
// オリジンが止まっている・まだ API が無いなど、200 の JSON が返らないときは控えに触らない。
async function syncFromOrigin(request, env) {
  if (!env.ANNOUNCE) return { ok: false };
  let data;
  try {
    const res = await fetch(new URL(NOTICE_API, request.url), { headers: { Accept: "application/json" } });
    if (res.status !== 200 || !(res.headers.get("Content-Type") || "").includes("application/json")) return { ok: false };
    data = await res.json();
  } catch {
    return { ok: false };
  }
  if (!data || typeof data.enabled !== "boolean") return { ok: false };
  const next = JSON.stringify({
    enabled: data.enabled,
    kind: KINDS.includes(data.kind) ? data.kind : "maintenance",
    start: typeof data.start === "string" ? data.start : null,
    end: typeof data.end === "string" ? data.end : null,
    source: "admin",
  });
  try {
    if ((await env.ANNOUNCE.get(ANNOUNCE_KEY)) === next) return { ok: true, changed: false };
    await env.ANNOUNCE.put(ANNOUNCE_KEY, next);
  } catch {
    return { ok: false };
  }
  cached = { at: Date.now(), value: parseAnnouncement(JSON.parse(next)) };
  return { ok: true, changed: true };
}

const INTL_TAG = { zh: "zh-CN" };

// 作業の日時を、その言語の書き方で日本時間として組み立てる。例: 12月23日(水) 9:00〜12:00(日本時間)
export function formatWhen(locale, a) {
  const tag = INTL_TAG[locale] || locale;
  const day = new Intl.DateTimeFormat(tag, { timeZone: "Asia/Tokyo", month: "short", day: "numeric", weekday: "short" });
  const time = new Intl.DateTimeFormat(tag, { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit", hourCycle: "h23" });
  const d1 = day.format(a.start);
  const d2 = day.format(a.end);
  const dash = locale === "ja" ? "〜" : "–";
  const range =
    d1 === d2
      ? `${d1} ${time.format(a.start)}${dash}${time.format(a.end)}`
      : `${d1} ${time.format(a.start)} ${dash} ${d2} ${time.format(a.end)}`;
  const tz = (ANNOUNCE[locale] || ANNOUNCE.ja).tz;
  return ["ja", "zh", "ko"].includes(locale) ? `${range}(${tz})` : `${range} (${tz})`;
}

// 作業内容の 1 文。手で書いた reason があればそれを、無ければ種別(電源工事・システム更新)から作る。
function reasonLine(locale, a) {
  const t = ANNOUNCE[locale] || ANNOUNCE.ja;
  let text = "";
  if (a.reason) text = a.reason[locale] || a.reason.en || a.reason.ja || "";
  else if (a.kind === "power") text = t.kindPower;
  else if (a.kind === "update") text = t.kindUpdate;
  return text ? t.reason.replace("{reason}", text) : "";
}

// 種別に合った文言の組。障害のときだけ、見出し・予告・作業中・画面本文が別の文面になる。
function textsFor(locale, a) {
  const t = ANNOUNCE[locale] || ANNOUNCE.ja;
  if (a.kind === "incident") {
    return { label: t.incidentLabel, upcoming: t.incidentUpcoming, ongoing: t.incidentOngoing, body: t.incidentBody, reason: "" };
  }
  return { label: t.label, upcoming: t.upcoming, ongoing: t.ongoing, body: t.body, reason: reasonLine(locale, a) };
}

// CSS の文字列リテラルにする。HTML の中に置くので < > & も数値で書く。
function cssString(s) {
  return '"' + s.replace(/[\\"<>&\n\r]/g, (c) => `\\${c.codePointAt(0).toString(16)} `) + '"';
}

// 帯を出すためのスタイル。<head> の末尾に入れ、body::before として描く。
// HTML に帯の要素を足すと(直接でも、スクリプトで後からでも)、React が画面を引き継ぐとき(ハイドレーション)に
// 「サーバーが返した覚えのない要素」と見なしてエラー(#418)になり、ページ全体を描き直してしまう。
// 疑似要素なら DOM の要素は増えないので、React の動きに影響しない。
export function renderBannerStyle(locale, a, phase) {
  const t = textsFor(locale, a);
  const text = (phase === "during" ? t.ongoing : t.upcoming).replace("{when}", formatWhen(locale, a));
  const content = `${t.label}: ${text}${t.reason ? ` ${t.reason}` : ""}`;
  return (
    `<style data-whenly-announce>body::before{content:${cssString(content)};display:block;` +
    `background:#fffbeb;border-bottom:1px solid #fde68a;color:#92400e;font-size:13px;line-height:1.6;` +
    `padding:8px 16px;text-align:center${locale === "ar" ? ";direction:rtl" : ""}}` +
    `@media print{body::before{display:none}}</style>`
  );
}

function withBanner(request, response, a, phase) {
  const type = response.headers.get("Content-Type") || "";
  if (request.method !== "GET" || !type.includes("text/html") || response.status >= 500) return response;
  let lang = null;
  return new HTMLRewriter()
    .on("html", {
      element(el) {
        const v = (el.getAttribute("lang") || "").split("-")[0];
        if (LOCALES.includes(v)) lang = v;
      },
    })
    .on("head", {
      element(el) {
        el.append(renderBannerStyle(lang || pickLocale(request), a, phase), { html: true });
      },
    })
    .transform(response);
}

// ---- メンテナンス画面 -------------------------------------------------------

export function renderPage(locale, a = null, phase = null) {
  const t = MESSAGES[locale] || MESSAGES.ja;
  const n = ANNOUNCE[locale] || ANNOUNCE.ja;
  const dir = locale === "ar" ? "rtl" : "ltr";
  let body = t.body;
  let reason = "";
  if (a && phase === "during") {
    const k = textsFor(locale, a);
    body = k.body.replace("{when}", formatWhen(locale, a));
    reason = k.reason;
  } else if (a && phase === "after") {
    body = n.overrun;
  }
  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="30">
<title>${escapeHtml(t.title)} | whenly</title>
<link rel="icon" href="${LOGO}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box}
  html,body{height:100%;margin:0}
  body{
    font-family:"Manrope",ui-sans-serif,system-ui,-apple-system,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif;
    color:#0f172a;
    background:radial-gradient(ellipse 80% 50% at 50% -20%,rgba(99,102,241,.12),transparent),linear-gradient(to bottom,#f7f7fb,#f7f7fb);
    -webkit-font-smoothing:antialiased;
    display:flex;flex-direction:column;min-height:100%;
  }
  main{flex:1;display:flex;align-items:center;justify-content:center;padding:64px 16px}
  .card{width:100%;max-width:480px;background:rgba(255,255,255,.8);backdrop-filter:blur(8px);border:1px solid #f1f5f9;border-radius:16px;padding:40px 32px;text-align:center;box-shadow:0 1px 2px rgba(226,232,240,.5)}
  .logo{width:56px;height:56px;border-radius:16px;box-shadow:0 10px 15px -3px rgba(165,180,252,.5);display:block;margin:0 auto 20px}
  .brand{font-size:28px;font-weight:800;letter-spacing:-.02em;background:linear-gradient(to bottom right,#0f172a,#475569);-webkit-background-clip:text;background-clip:text;color:transparent;margin:0 0 20px}
  .badge{display:inline-flex;align-items:center;gap:8px;border-radius:9999px;background:#fffbeb;color:#b45309;font-size:12px;font-weight:600;padding:6px 12px;margin-bottom:16px}
  .dot{width:8px;height:8px;border-radius:9999px;background:#f59e0b;animation:pulse 1.4s ease-in-out infinite}
  @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}
  h1{font-size:22px;font-weight:800;letter-spacing:-.01em;margin:0 0 12px;line-height:1.35}
  p{margin:0;color:#64748b;font-size:14px;line-height:1.7}
  p.reason{margin-top:8px;color:#475569;font-weight:600}
  p.note{margin-top:12px;color:#94a3b8;font-size:12px}
  a.btn{display:inline-block;margin-top:24px;border-radius:9999px;padding:10px 24px;font-size:14px;font-weight:600;color:#fff;text-decoration:none;background:linear-gradient(to right,#4f46e5,#7c3aed);box-shadow:0 1px 2px rgba(165,180,252,.5)}
  a.btn:hover{filter:brightness(1.1)}
  footer{padding:24px;text-align:center;font-size:12px;color:#94a3b8}
  footer a{color:inherit;text-decoration:none}
  footer a:hover{color:#475569;text-decoration:underline}
</style>
</head>
<body>
<main>
  <div class="card">
    <img class="logo" src="${LOGO}" alt="whenly" width="56" height="56">
    <p class="brand">whenly</p>
    <div class="badge"><span class="dot"></span>503 Service Unavailable</div>
    <h1>${escapeHtml(t.title)}</h1>
    <p>${escapeHtml(body)}</p>${reason ? `\n    <p class="reason">${escapeHtml(reason)}</p>` : ""}
    <p class="note">${escapeHtml(t.note)}</p>
    <a class="btn" href="javascript:location.reload()">${escapeHtml(t.retry)}</a>
  </div>
</main>
<footer><a href="https://paps.jp" target="_blank" rel="noopener noreferrer">&copy; PAPS</a></footer>
</body>
</html>`;
}

function maintenanceResponse(request, a, phase, now) {
  const accept = request.headers.get("Accept") || "";
  const wantsHtml = accept.includes("text/html") || accept === "*/*" || accept === "";
  const during = a && phase === "during";
  const headers = {
    "Cache-Control": "no-store",
    // 作業時間内なら、終了予定までの秒数を伝える(検索エンジンの再訪の目安になる)。
    "Retry-After": String(during ? Math.max(120, Math.ceil((a.end - now) / 1000)) : 120),
    "X-Robots-Tag": "noindex",
    "X-Whenly-Maintenance": "1",
  };
  if (!wantsHtml) {
    const payload = { error: "maintenance" };
    if (during) payload.until = new Date(a.end).toISOString();
    return new Response(JSON.stringify(payload), {
      status: 503,
      headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
    });
  }
  return new Response(renderPage(pickLocale(request), a, phase), {
    status: 503,
    headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request, env, ctx) {
    const now = Date.now();
    if (new URL(request.url).pathname === SYNC_PATH) {
      // 管理画面で保存した直後に、アプリがここを叩いて取り込みを依頼する。
      // 取り込むだけで、外から値を渡すことはできないので認証は付けていない。
      if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
      lastSync = now;
      return Response.json(await syncFromOrigin(request, env), { headers: { "Cache-Control": "no-store" } });
    }
    const a = await loadAnnouncement(env);
    const phase = phaseOf(a, now);

    if (env.FORCE_MAINTENANCE === "1") {
      return maintenanceResponse(request, a, phase, now);
    }
    let response;
    try {
      response = await fetch(request);
    } catch {
      return maintenanceResponse(request, a, phase, now);
    }
    if (OUTAGE_STATUSES.has(response.status)) {
      return maintenanceResponse(request, a, phase, now);
    }
    if (now - lastSync > SYNC_MS) {
      lastSync = now;
      ctx.waitUntil(syncFromOrigin(request, env));
    }
    if (phase === "before" || phase === "during") {
      try {
        return withBanner(request, response, a, phase);
      } catch {
        return response;
      }
    }
    return response;
  },
};
