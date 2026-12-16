// IndexNow(Bing・Yandex・Naver・Seznam など)へ、サイトマップの全URLを通知する。
// 新しいページを公開・更新してデプロイしたあとに実行する:
//
//   node scripts/indexnow.mjs            # 本番サイトマップの全URLを送信
//   node scripts/indexnow.mjs --dry-run  # 送信せず件数だけ表示
//
// キーは public/<key>.txt として配信している(IndexNow の所有確認用)。
// Google は IndexNow に対応していないので、Google 向けは Search Console で
// サイトマップを送信する。
const HOST = "whenly.paps.jp";
const KEY = "fed4cb6e0fdb538d363837dff05edfa3";
const BASE = `https://${HOST}`;

const dryRun = process.argv.includes("--dry-run");

const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
const urls = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))];
console.log(`sitemap: ${urls.length} URLs`);

const keyCheck = await fetch(`${BASE}/${KEY}.txt`);
if (!keyCheck.ok || (await keyCheck.text()).trim() !== KEY) {
  console.error(`key file is not served at ${BASE}/${KEY}.txt (deploy first)`);
  process.exit(1);
}

if (dryRun) {
  console.log("dry run: nothing sent");
  process.exit(0);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${BASE}/${KEY}.txt`, urlList: urls }),
});
// 200: 受理 / 202: 受理(キー確認待ち) / 403: キー不一致 / 422: ホスト不一致 / 429: 送りすぎ
console.log(`indexnow: HTTP ${res.status} ${res.statusText}`);
process.exit(res.ok ? 0 : 1);
