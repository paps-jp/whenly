import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import {
  COMPARE_INDEX_PATH,
  COMPARE_SLUGS,
  GUIDE_INDEX_PATH,
  INDEXABLE_PATHS,
  LOCALES,
  NOINDEX_PUBLIC_PATHS,
  localizedPath,
  pathForCompare,
  pathForGuide,
} from "@/lib/i18n/config";

const baseUrl = process.env.APP_BASE_URL ?? "https://whenly.paps.jp";

// ログイン・登録系と /start は検索結果に出す価値が薄いため noindex にしており、
// サイトマップからも除外する(一覧は config の NOINDEX_PUBLIC_PATHS)。
const SITEMAP_EXCLUDED_PATHS: readonly string[] = NOINDEX_PUBLIC_PATHS;

// 多言語化していない単独ページ(運営情報など)。日本語URLのみで提供する。
const STATIC_JA_PATHS: readonly string[] = ["/about", "/security", "/privacy", "/terms"];

function settings(pathname: string): {
  changeFrequency: "monthly" | "yearly";
  priority: number;
} {
  if (pathname === "/") return { changeFrequency: "monthly", priority: 1 };
  if (pathname.startsWith("/use/")) return { changeFrequency: "monthly", priority: 0.8 };
  if (pathname === "/use") return { changeFrequency: "monthly", priority: 0.7 };
  return { changeFrequency: "yearly", priority: 0.3 };
}

// 公開ページ(トップ・用途別・アカウントなしで始める)を言語ごとのURLで列挙し、
// 各エントリに hreflang の alternates を付ける。ログイン系は検索結果に出さない。
export default function sitemap(): MetadataRoute.Sitemap {
  const localizedEntries = INDEXABLE_PATHS.filter(
    (pathname) => !SITEMAP_EXCLUDED_PATHS.includes(pathname)
  ).flatMap((pathname) => {
    const languages = Object.fromEntries(
      LOCALES.map((locale) => [locale, `${baseUrl}${localizedPath(locale, pathname)}`])
    );
    return LOCALES.map((locale) => ({
      url: `${baseUrl}${localizedPath(locale, pathname)}`,
      ...settings(pathname),
      alternates: { languages },
    }));
  });

  const staticEntries = STATIC_JA_PATHS.map((pathname) => ({
    url: `${baseUrl}${pathname}`,
    changeFrequency: "yearly" as const,
    priority: 0.3,
  }));

  // 比較ページは対象ツールの言語で 1 本ずつ(言語別URLなし)。先頭は日本語のまとめページ。
  const compareEntries = [COMPARE_INDEX_PATH, ...COMPARE_SLUGS.map(pathForCompare)].map((pathname) => ({
    url: `${baseUrl}${pathname}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // 幹事・日程調整ガイド(日本語のみ)。記事ごとの最終更新日を lastModified に出す。
  const latestGuideUpdate = GUIDES.map((g) => g.updated).sort().at(-1);
  const guideEntries = [
    {
      url: `${baseUrl}${GUIDE_INDEX_PATH}`,
      lastModified: latestGuideUpdate,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...GUIDES.map((g) => ({
      url: `${baseUrl}${pathForGuide(g.slug)}`,
      lastModified: g.updated,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [...localizedEntries, ...compareEntries, ...guideEntries, ...staticEntries];
}
