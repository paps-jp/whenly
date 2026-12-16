"use client";

import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_NAMES,
  isPublicPath,
  localizedPath,
  type Locale,
} from "@/lib/i18n/config";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// 選んだ言語を Cookie に保存する(proxy.ts の setLocaleCookie と同じ内容)。
function rememberLocale(code: Locale) {
  window.document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
}

// qr.paps.jp と同じ、言語ごとの <a> リンク一覧。クローラーも辿れる。
//
// 公開ページでは、リンク先をその言語の正規URL(日本語はプレフィックスなし、他は /<言語>/...)
// にする。以前は日本語も /ja/... にリンクして proxy.ts のリダイレクトに任せていたが、
// クローラーが全ページ×全言語から /ja/... の一時リダイレクトを辿り続けてしまうため、
// 正規URLへ直接リンクし、言語の希望はクリック時に Cookie へ保存する。
//
// 公開ページ以外(ダッシュボードなど)は従来どおり /<言語><現在のパス> にリンクし、
// proxy.ts が Cookie を保存してプレフィックスなしへリダイレクトする。
export function LanguageSwitcher({
  locale,
  pathname,
  label,
}: {
  locale: Locale;
  pathname: string;
  label: string;
}) {
  const suffix = pathname === "/" ? "" : pathname;
  const isPublic = isPublicPath(pathname);

  const hrefFor = (code: Locale) =>
    isPublic ? localizedPath(code, pathname) : `/${code}${suffix}`;

  return (
    <nav aria-label={label} className="flex flex-wrap justify-center gap-x-1 gap-y-1 text-xs">
      {LOCALES.map((code, i) => (
        <span key={code} className="inline-flex items-center">
          {i > 0 && <span className="mx-1 text-slate-300">|</span>}
          {code === locale ? (
            <span aria-current="page" className="font-semibold text-slate-700">
              {LOCALE_NAMES[code]}
            </span>
          ) : (
            <a
              href={hrefFor(code)}
              hrefLang={code}
              lang={code}
              // 日本語の正規URLにはプレフィックスがなく、URLだけでは言語が伝わらないので
              // Cookie に保存してから移動する(他の言語は proxy.ts も同じ Cookie を保存する)。
              onClick={() => rememberLocale(code)}
              className="text-indigo-600 hover:underline"
            >
              {LOCALE_NAMES[code]}
            </a>
          )}
        </span>
      ))}
    </nav>
  );
}
