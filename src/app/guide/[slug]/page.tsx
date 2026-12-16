import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { StartGuestOrganizerForm } from "@/components/StartGuestOrganizerForm";
import { IconBadge } from "@/components/Icons";
import { GUIDES, getGuide, type GuideBlock } from "@/lib/guides";
import { USE_CASE_ICONS } from "@/lib/use-cases";
import {
  COMPARE_INDEX_PATH,
  EYECATCH_SIZE,
  GUIDE_INDEX_PATH,
  GUIDE_SLUGS,
  eyecatchPath,
  getMessages,
  isGuideSlug,
  pathForGuide,
  pathForUseCase,
} from "@/lib/i18n";

const baseUrl = process.env.APP_BASE_URL ?? "https://whenly.paps.jp";

const cardClass =
  "rounded-2xl border border-slate-100 bg-white/80 p-6 text-start shadow-sm shadow-slate-200/50 backdrop-blur";

const linkCardClass =
  "flex items-center gap-3 rounded-xl border border-slate-100 bg-white/80 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50";

export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isGuideSlug(slug)) return {};
  const guide = getGuide(slug);
  const path = pathForGuide(slug);
  return {
    title: { absolute: `${guide.title} | whenly` },
    description: guide.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      title: `${guide.title} | whenly`,
      description: guide.description,
      publishedTime: guide.published,
      modifiedTime: guide.updated,
      images: [{ url: eyecatchPath("ja"), ...EYECATCH_SIZE, alt: guide.heading }],
    },
  };
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

function Block({ block }: { block: GuideBlock }) {
  if ("p" in block) {
    return <p className="text-sm leading-relaxed text-slate-700 sm:text-base">{block.p}</p>;
  }
  if ("ul" in block) {
    return (
      <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-slate-700 sm:text-base">
        {block.ul.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  if ("ol" in block) {
    return (
      <ol className="list-decimal space-y-2 ps-5 text-sm leading-relaxed text-slate-700 sm:text-base">
        {block.ol.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  }
  if ("template" in block) {
    return (
      <figure className="overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50/40">
        <figcaption className="flex items-center justify-between gap-3 border-b border-indigo-100 bg-white/70 px-4 py-2.5">
          <span className="text-xs font-semibold text-indigo-700">文例: {block.label}</span>
          <CopyLinkButton text={block.template} />
        </figcaption>
        <p className="whitespace-pre-wrap break-words px-4 py-4 text-sm leading-relaxed text-slate-800">
          {block.template}
        </p>
      </figure>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white/80 shadow-sm shadow-slate-200/50">
      <table className="w-full min-w-[480px] text-start text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/80 text-xs text-slate-500">
            {block.table.head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {block.table.rows.map((row) => (
            <tr key={row.join("|")} className="align-top">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-4 py-3 text-start font-semibold text-slate-800">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-4 py-3 text-slate-700">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 幹事・日程調整ガイドの記事ページ(日本語のみ。proxy が FIXED_LOCALE_PATHS で言語を固定)。
export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isGuideSlug(slug)) notFound();

  const guide = getGuide(slug);
  const m = getMessages("ja");
  const L = m.landing;
  const pageUrl = `${baseUrl}${pathForGuide(slug)}`;
  const others = GUIDES.filter((g) => g.slug !== slug);
  // 関連記事は、同じ用途を扱う記事を優先して 4 件。
  const related = [
    ...others.filter((g) => g.useCases.some((u) => guide.useCases.includes(u))),
    ...others.filter((g) => !g.useCases.some((u) => guide.useCases.includes(u))),
  ].slice(0, 4);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "whenly", item: `${baseUrl}/` },
        { "@type": "ListItem", position: 2, name: "幹事・日程調整ガイド", item: `${baseUrl}${GUIDE_INDEX_PATH}` },
        { "@type": "ListItem", position: 3, name: guide.heading, item: pageUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.heading,
      description: guide.description,
      inLanguage: "ja",
      datePublished: guide.published,
      dateModified: guide.updated,
      image: `${baseUrl}${eyecatchPath("ja")}`,
      mainEntityOfPage: pageUrl,
      author: { "@type": "Organization", name: "whenly(NPO法人ぱっぷす)", url: baseUrl },
      publisher: { "@id": `${baseUrl}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: guide.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="breadcrumb" className="text-xs text-slate-400">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-indigo-600 hover:underline">
              {L.navHome}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={GUIDE_INDEX_PATH} className="hover:text-indigo-600 hover:underline">
              幹事・日程調整ガイド
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-slate-600">{guide.heading}</li>
        </ol>
      </nav>

      <article className="flex flex-col gap-10">
        <header>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900">
            {guide.heading}
          </h1>
          <p className="mt-3 text-xs text-slate-400">
            <time dateTime={guide.updated}>最終更新: {formatDate(guide.updated)}</time>
          </p>
          <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">{guide.lead}</p>
        </header>

        {/* 目次 */}
        <nav aria-label="目次" className={cardClass}>
          <h2 className="text-sm font-bold text-slate-900">この記事の内容</h2>
          <ol className="mt-3 list-decimal space-y-1.5 ps-5 text-sm text-slate-600">
            {guide.sections.map((s, i) => (
              <li key={s.heading}>
                <a href={`#s${i + 1}`} className="hover:text-indigo-600 hover:underline">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {guide.sections.map((s, i) => (
          <section key={s.heading} id={`s${i + 1}`} className="flex scroll-mt-6 flex-col gap-4">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {s.heading}
            </h2>
            {s.blocks.map((block, j) => (
              <Block key={j} block={block} />
            ))}
          </section>
        ))}
      </article>

      {/* CTA */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-10 text-center text-white shadow-lg shadow-indigo-300/40">
        <h2 className="text-2xl font-extrabold tracking-tight">出欠表のURLを30秒で作る</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">
          登録もインストールも不要。候補日を入れてURLを送るだけで、参加者はログインなしで◯△×を回答できます。すべて無料です。
        </p>
        <div className="mx-auto mt-6 max-w-xs [&_button]:bg-white [&_button]:text-indigo-700 [&_button]:shadow-sm">
          <StartGuestOrganizerForm label={L.heroCta} />
        </div>
      </section>

      {/* FAQ */}
      <section>
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          よくある質問
        </h2>
        <div className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white/80 shadow-sm shadow-slate-200/50 backdrop-blur">
          {guide.faqs.map((f) => (
            <details key={f.q} className="group px-6 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                <h3 className="text-base font-semibold">{f.q}</h3>
                <span aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 関連する用途・記事 */}
      <section className="grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">この場面で使う</h2>
          <ul className="mt-3 space-y-2">
            {guide.useCases.map((s) => (
              <li key={s}>
                <Link href={pathForUseCase(s)} className={linkCardClass}>
                  <IconBadge name={USE_CASE_ICONS[s]} className="h-8 w-8 shrink-0 rounded-lg" />
                  {m.useCases[s].heading}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/use" className="inline-block px-1 text-sm font-semibold text-indigo-600 hover:underline">
                {m.useCasePage.viewAll} →
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">あわせて読みたい</h2>
          <ul className="mt-3 space-y-2">
            {related.map((g) => (
              <li key={g.slug}>
                <Link href={pathForGuide(g.slug)} className={linkCardClass}>
                  <IconBadge name="bookOpen" className="h-8 w-8 shrink-0 rounded-lg" />
                  {g.heading}
                </Link>
              </li>
            ))}
            <li className="flex flex-wrap gap-x-4 gap-y-1 px-1">
              <Link href={GUIDE_INDEX_PATH} className="text-sm font-semibold text-indigo-600 hover:underline">
                ガイド一覧 →
              </Link>
              <Link href={COMPARE_INDEX_PATH} className="text-sm font-semibold text-indigo-600 hover:underline">
                日程調整ツールの比較 →
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
