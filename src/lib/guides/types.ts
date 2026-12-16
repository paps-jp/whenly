import type { GuideSlug, UseCaseSlug } from "@/lib/i18n/config";

// 記事本文の 1 ブロック。キーの有無で種類を判別する。
// template は「そのままコピーして使える文例」で、コピーボタン付きで表示する。
export type GuideBlock =
  | { readonly p: string }
  | { readonly ul: readonly string[] }
  | { readonly ol: readonly string[] }
  | { readonly template: string; readonly label: string }
  | {
      readonly table: {
        readonly head: readonly string[];
        readonly rows: readonly (readonly string[])[];
      };
    };

export type GuideSection = {
  readonly heading: string;
  readonly blocks: readonly GuideBlock[];
};

export type GuideFaq = { readonly q: string; readonly a: string };

// 幹事・日程調整ガイドの記事 1 本分(日本語のみ)。
export type Guide = {
  readonly slug: GuideSlug;
  readonly title: string;
  readonly description: string;
  readonly heading: string;
  readonly lead: string;
  // 公開日・最終更新日(YYYY-MM-DD)。JSON-LD と sitemap の lastModified に使う。
  readonly published: string;
  readonly updated: string;
  readonly sections: readonly GuideSection[];
  readonly faqs: readonly GuideFaq[];
  // 記事末尾と用途別ページからの相互リンクに使う、関連する用途。
  readonly useCases: readonly UseCaseSlug[];
};
