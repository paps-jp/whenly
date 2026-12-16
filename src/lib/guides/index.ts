import { GUIDE_SLUGS, type GuideSlug, type UseCaseSlug } from "@/lib/i18n/config";
import { guidesHowto } from "./howto";
import { guidesParty } from "./party";
import { guidesWork } from "./work";
import type { Guide } from "./types";

export type { Guide, GuideBlock, GuideSection } from "./types";

const BY_SLUG = new Map<GuideSlug, Guide>(
  [...guidesWork, ...guidesParty, ...guidesHowto].map((g) => [g.slug, g])
);

// GUIDE_SLUGS の順(一覧ページの表示順)に並べた全記事。
export const GUIDES: readonly Guide[] = GUIDE_SLUGS.map((slug) => {
  const guide = BY_SLUG.get(slug);
  if (!guide) throw new Error(`guide not found: ${slug}`);
  return guide;
});

export function getGuide(slug: GuideSlug): Guide {
  const guide = BY_SLUG.get(slug);
  if (!guide) throw new Error(`guide not found: ${slug}`);
  return guide;
}

// トップページなどに出す代表的な記事。
export const FEATURED_GUIDES: readonly GuideSlug[] = [
  "nittei-chousei-mail",
  "line-shukketsu-bunrei",
  "nomikai-kanji",
  "kouhobi-dashikata",
  "saisoku-bunrei",
  "shukketsuhyou-tsukurikata",
];

// 用途別ページに出す関連記事。その用途を挙げている記事を優先し、足りなければ代表記事で補う。
export function guidesForUseCase(slug: UseCaseSlug, limit = 3): readonly Guide[] {
  const direct = GUIDES.filter((g) => g.useCases.includes(slug));
  const rest = FEATURED_GUIDES.map(getGuide).filter((g) => !direct.includes(g));
  return [...direct, ...rest].slice(0, limit);
}
