// qr.paps.jp と同じ対応言語。順序は言語切替の表示順。
export const LOCALES = [
  "ja", "en", "ko", "zh", "ru", "ar", "hi", "es", "bn", "pt", "id", "uk",
] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ja";

export const LOCALE_COOKIE = "whenly_lang";
export const LOCALE_HEADER = "x-whenly-locale";
export const PATHNAME_HEADER = "x-whenly-pathname";

// 言語切替に表示する各言語の自称。
export const LOCALE_NAMES: Record<Locale, string> = {
  ja: "日本語",
  en: "English",
  ko: "한국어",
  zh: "中文",
  ru: "Русский",
  ar: "العربية",
  hi: "हिन्दी",
  es: "Español",
  bn: "বাংলা",
  pt: "Português",
  id: "Indonesia",
  uk: "Українська",
};

export const OG_LOCALES: Record<Locale, string> = {
  ja: "ja_JP",
  en: "en_US",
  ko: "ko_KR",
  zh: "zh_CN",
  ru: "ru_RU",
  ar: "ar_AR",
  hi: "hi_IN",
  es: "es_ES",
  bn: "bn_BD",
  pt: "pt_BR",
  id: "id_ID",
  uk: "uk_UA",
};

// 言語プレフィックス付きURL(/en, /en/start など)を提供する公開ページ。
// それ以外(ダッシュボード・共有URLなど)はプレフィックスなしのURLのみで、
// 言語はCookie / Accept-Language で決まる。
export const PUBLIC_PATHS = [
  "/",
  "/start",
  "/use",
  "/login",
  "/signup",
  "/forgot-password",
  "/member/login",
  "/member/signup",
  "/member/forgot-password",
] as const;

// 用途別ランディング(/use/<slug>)。辞書の useCases のキーと一致させる。
// CORE は messages/<locale>.ts に、EXTRA は use-cases/<locale>.ts に本文を置く。
export const CORE_USE_CASE_SLUGS = [
  "nomikai",
  "dousoukai",
  "nijikai",
  "kangeikai",
  "circle",
  "kaigi",
  "volunteer",
  "lesson",
] as const;

export const EXTRA_USE_CASE_SLUGS = [
  // 飲み会・パーティー
  "bounenkai",
  "shinnenkai",
  "hanami",
  "bbq",
  "hanabi",
  "christmas",
  "birthday",
  "joshikai",
  "lunch",
  "online",
  "uchiage",
  // スポーツ・趣味・レジャー
  "futsal",
  "golf",
  "baseball",
  "tennis",
  "bowling",
  "camp",
  "ski",
  "trip",
  "hiking",
  "band",
  "boardgame",
  // 学校・家族・地域
  "bukatsu",
  "hogoshakai",
  "kodomokai",
  "jichikai",
  "family",
  "obkai",
  "happyoukai",
  // 仕事
  "uchiawase",
  "mensetsu",
  "shift",
  "study",
  "seminar",
  "workshop",
  "project",
] as const;

export const USE_CASE_SLUGS = [...CORE_USE_CASE_SLUGS, ...EXTRA_USE_CASE_SLUGS] as const;

export type CoreUseCaseSlug = (typeof CORE_USE_CASE_SLUGS)[number];
export type ExtraUseCaseSlug = (typeof EXTRA_USE_CASE_SLUGS)[number];
export type UseCaseSlug = (typeof USE_CASE_SLUGS)[number];

export function isUseCaseSlug(value: string): value is UseCaseSlug {
  return (USE_CASE_SLUGS as readonly string[]).includes(value);
}

export function pathForUseCase(slug: UseCaseSlug): string {
  return `/use/${slug}`;
}

// 言語プレフィックス付きURLと sitemap の対象になる、すべての公開ページ。
export const INDEXABLE_PATHS: readonly string[] = [
  ...PUBLIC_PATHS,
  ...USE_CASE_SLUGS.map(pathForUseCase),
];

// 言語別URLは提供するが、検索結果に出す価値が薄いので noindex にし、
// hreflang / sitemap からも外す公開ページ(操作用の薄いページ・ログイン系)。
export const NOINDEX_PUBLIC_PATHS: readonly string[] = [
  "/start",
  "/login",
  "/signup",
  "/forgot-password",
  "/member/login",
  "/member/signup",
  "/member/forgot-password",
];

export function isNoindexPublicPath(pathname: string): boolean {
  return NOINDEX_PUBLIC_PATHS.includes(pathname);
}

// 他ツールとの比較ページ(/compare/<slug>)。対象ツールの市場に合わせて言語を固定し、
// 言語プレフィックス付きURLや hreflang は出さない。
export const COMPARE_SLUGS = [
  "chouseisan",
  "densuke",
  "line-schedule",
  "when2meet",
  "doodle",
] as const;

export type CompareSlug = (typeof COMPARE_SLUGS)[number];

export const COMPARE_LOCALES: Record<CompareSlug, Locale> = {
  chouseisan: "ja",
  densuke: "ja",
  "line-schedule": "ja",
  when2meet: "en",
  doodle: "en",
};

export function isCompareSlug(value: string): value is CompareSlug {
  return (COMPARE_SLUGS as readonly string[]).includes(value);
}

export function pathForCompare(slug: CompareSlug): string {
  return `/compare/${slug}`;
}

// 比較ページの一覧(日本語のツール比較まとめ)。
export const COMPARE_INDEX_PATH = "/compare";

// 幹事・日程調整ガイド(/guide/<slug>)。日本語のみで提供する読み物。
// 本文は src/lib/guides/ に置く。
export const GUIDE_INDEX_PATH = "/guide";

export const GUIDE_SLUGS = [
  // メール・メッセージの文例
  "nittei-chousei-mail",
  "henshin-bunrei",
  "nittei-henkou-mail",
  "nittei-awanai",
  "tsugou-kikikata",
  "mensetsu-nittei-mail",
  "kari-osae",
  "saisoku-bunrei",
  "line-shukketsu-bunrei",
  // 幹事の段取り
  "nomikai-kanji",
  "nomikai-anketo",
  "bounenkai-kanji",
  "shinnenkai-kanji",
  "kangeikai-annai",
  "soubetsukai-kanji",
  "dousoukai-kanji",
  // 日程調整の進め方
  "nittei-chousei-yarikata",
  "yotei-awaseru",
  "nittei-anketo",
  "google-form-nittei",
  "kaigi-nittei-chousei",
  "kouhobi-dashikata",
  "shukketsuhyou-tsukurikata",
  "oozei-nittei-chousei",
] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

export function isGuideSlug(value: string): value is GuideSlug {
  return (GUIDE_SLUGS as readonly string[]).includes(value);
}

export function pathForGuide(slug: GuideSlug): string {
  return `${GUIDE_INDEX_PATH}/${slug}`;
}

// 表示言語を固定するページ。proxy が Cookie / Accept-Language より優先して適用する。
// 運営情報ページとガイドは日本語のみ、比較ページは対象ツールの言語で提供する。
export const FIXED_LOCALE_PATHS: Readonly<Record<string, Locale>> = {
  "/about": "ja",
  "/security": "ja",
  "/privacy": "ja",
  "/terms": "ja",
  [COMPARE_INDEX_PATH]: "ja",
  ...Object.fromEntries(COMPARE_SLUGS.map((slug) => [pathForCompare(slug), COMPARE_LOCALES[slug]])),
  [GUIDE_INDEX_PATH]: "ja",
  ...Object.fromEntries(GUIDE_SLUGS.map((slug) => [pathForGuide(slug), "ja" as Locale])),
};

// 言語別のアイキャッチ画像(トップの hero と OGP で共用、1600x840)。
export function eyecatchPath(locale: Locale): string {
  return `/eyecatch/${locale}.jpg`;
}

export const EYECATCH_SIZE = { width: 1600, height: 840 } as const;

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export function isRTL(locale: Locale): boolean {
  return locale === "ar";
}

export function isPublicPath(pathname: string): boolean {
  return INDEXABLE_PATHS.includes(pathname);
}

// 公開ページの言語別URL。日本語(デフォルト)はプレフィックスなし。
export function localizedPath(locale: Locale, pathname: string): string {
  if (locale === DEFAULT_LOCALE) return pathname;
  return pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
}

// パスの先頭が言語コードならそれを取り除き、[言語, 残りのパス] を返す。
export function splitLocalePrefix(pathname: string): [Locale | null, string] {
  const match = pathname.match(/^\/([a-z]{2})(?=\/|$)/);
  if (match && isLocale(match[1])) {
    const rest = pathname.slice(match[0].length) || "/";
    return [match[1], rest];
  }
  return [null, pathname];
}

// Accept-Language ヘッダーから対応言語を選ぶ。一致しなければ null。
export function detectLocale(acceptLanguage: string | null): Locale | null {
  if (!acceptLanguage) return null;
  const candidates = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="));
      const quality = q ? parseFloat(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), quality: Number.isNaN(quality) ? 0 : quality };
    })
    .filter((c) => c.tag && c.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of candidates) {
    const primary = tag.split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return null;
}
