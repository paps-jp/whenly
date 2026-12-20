import { GUIDE_SLUGS, type GuideSlug, type UseCaseSlug } from "@/lib/i18n/config";
import { guidesHowto } from "./howto";
import { guidesMail } from "./mail";
import { guidesMethod } from "./method";
import { guidesParty } from "./party";
import { guidesSeason } from "./season";
import { guidesWork } from "./work";
import type { Guide } from "./types";

export type { Guide, GuideBlock, GuideSection } from "./types";

const BY_SLUG = new Map<GuideSlug, Guide>(
  [
    ...guidesWork,
    ...guidesMail,
    ...guidesParty,
    ...guidesSeason,
    ...guidesMethod,
    ...guidesHowto,
  ].map((g) => [
    g.slug,
    g,
  ])
);

export function getGuide(slug: GuideSlug): Guide {
  const guide = BY_SLUG.get(slug);
  if (!guide) throw new Error(`guide not found: ${slug}`);
  return guide;
}

// GUIDE_SLUGS の順に並べた全記事。
export const GUIDES: readonly Guide[] = GUIDE_SLUGS.map(getGuide);

// 一覧ページの見出しごとの分類。関連記事を選ぶときにも使う。
export const GUIDE_CATEGORIES: readonly {
  readonly key: string;
  readonly heading: string;
  readonly lead: string;
  readonly slugs: readonly GuideSlug[];
}[] = [
  {
    key: "mail",
    heading: "メール・LINEの文例",
    lead: "日程の相談、返信、変更のお願い、催促まで。場面ごとにコピーして使えます。",
    slugs: [
      "nittei-chousei-mail",
      "henshin-bunrei",
      "nittei-henkou-mail",
      "nittei-awanai",
      "tsugou-kikikata",
      "mensetsu-nittei-mail",
      "kari-osae",
      "saisoku-bunrei",
      "line-shukketsu-bunrei",
    ],
  },
  {
    key: "kanji",
    heading: "幹事の段取り",
    lead: "準備の時期、会費の決め方、案内文、当日の進行表をまとめています。",
    slugs: [
      "nomikai-kanji",
      "nomikai-anketo",
      "bounenkai-kanji",
      "shinnenkai-kanji",
      "kangeikai-annai",
      "soubetsukai-kanji",
      "dousoukai-kanji",
    ],
  },
  {
    key: "howto",
    heading: "日程調整の進め方",
    lead: "日程調整のやり方、候補日の出し方、出欠表やアンケートの作り方、人数が多いときの決め方です。",
    slugs: [
      "nittei-chousei-yarikata",
      "yotei-awaseru",
      "nittei-anketo",
      "google-form-nittei",
      "kaigi-nittei-chousei",
      "kouhobi-dashikata",
      "shukketsuhyou-tsukurikata",
      "oozei-nittei-chousei",
    ],
  },
];

const CATEGORY_OF = new Map<GuideSlug, string>(
  GUIDE_CATEGORIES.flatMap((c) => c.slugs.map((slug) => [slug, c.key] as const))
);
for (const slug of GUIDE_SLUGS) {
  if (!CATEGORY_OF.has(slug)) throw new Error(`guide has no category: ${slug}`);
}
if (CATEGORY_OF.size !== GUIDE_SLUGS.length) throw new Error("guide categories are out of sync");

// トップページなどに出す代表的な記事。
export const FEATURED_GUIDES: readonly GuideSlug[] = [
  "nittei-chousei-yarikata",
  "nittei-chousei-mail",
  "line-shukketsu-bunrei",
  "nomikai-kanji",
  "kouhobi-dashikata",
  "nittei-anketo",
];

// 記事末尾に出す関連記事。同じ分類で、扱う用途が多く重なる記事ほど上に来る。
export function relatedGuides(slug: GuideSlug, limit = 4): readonly Guide[] {
  const guide = getGuide(slug);
  const category = CATEGORY_OF.get(slug);
  const score = (g: Guide) =>
    g.useCases.filter((u) => guide.useCases.includes(u)).length * 2 +
    (CATEGORY_OF.get(g.slug) === category ? 3 : 0);
  return GUIDES.filter((g) => g.slug !== slug)
    .map((g, i) => ({ g, i, s: score(g) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.g);
}

// 用途別ページに出す関連記事。その用途を挙げている記事を、その用途そのものの記事
// (slug に用途名を含む)、useCases の中で前に挙げている記事の順に並べ、足りなければ代表記事で補う。
export function guidesForUseCase(slug: UseCaseSlug, limit = 3): readonly Guide[] {
  const direct = GUIDES.filter((g) => g.useCases.includes(slug))
    .map((g, i) => ({ g, i, rank: g.slug.includes(slug) ? -1 : g.useCases.indexOf(slug) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((x) => x.g);
  const rest = FEATURED_GUIDES.map(getGuide).filter((g) => !direct.includes(g));
  return [...direct, ...rest].slice(0, limit);
}
