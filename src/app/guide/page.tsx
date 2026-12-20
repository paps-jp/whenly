import Link from "next/link";
import type { Metadata } from "next";
import { StartGuestOrganizerForm } from "@/components/StartGuestOrganizerForm";
import { IconBadge } from "@/components/Icons";
import { GUIDES, GUIDE_CATEGORIES, getGuide } from "@/lib/guides";
import {
  COMPARE_INDEX_PATH,
  EYECATCH_SIZE,
  GUIDE_INDEX_PATH,
  eyecatchPath,
  getMessages,
  pathForGuide,
} from "@/lib/i18n";

const baseUrl = process.env.APP_BASE_URL ?? "https://whenly.paps.jp";

const TITLE = "幹事・日程調整ガイド｜例文とチェックリストで段取りが分かる";
const DESCRIPTION =
  "日程調整メールの例文、日程変更や都合が合わないときの伝え方、LINEでの出欠確認の文例、飲み会・忘年会・新年会・送別会・同窓会の幹事の段取り、候補日の出し方まで。そのまま使えるテンプレートつきで解説します。";
const HEADING = "幹事・日程調整ガイド";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | whenly` },
  description: DESCRIPTION,
  alternates: { canonical: GUIDE_INDEX_PATH },
  openGraph: {
    url: GUIDE_INDEX_PATH,
    title: `${TITLE} | whenly`,
    description: DESCRIPTION,
    images: [{ url: eyecatchPath("ja"), ...EYECATCH_SIZE, alt: HEADING }],
  },
};

// 幹事・日程調整ガイドの一覧(日本語のみ)。
export default function GuideIndexPage() {
  const L = getMessages("ja").landing;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "whenly", item: `${baseUrl}/` },
        { "@type": "ListItem", position: 2, name: HEADING, item: `${baseUrl}${GUIDE_INDEX_PATH}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: HEADING,
      numberOfItems: GUIDES.length,
      itemListElement: GUIDES.map((g, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: g.heading,
        url: `${baseUrl}${pathForGuide(g.slug)}`,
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
          <li className="text-slate-600">{HEADING}</li>
        </ol>
      </nav>

      <section className="text-center">
        <IconBadge name="bookOpen" className="mx-auto h-14 w-14 rounded-2xl" />
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">{HEADING}</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
          日程調整のメールやLINEの文例、幹事の段取り、候補日の出し方をまとめました。文例はボタンひとつでコピーして、そのまま使えます。
        </p>
      </section>

      {GUIDE_CATEGORIES.map((c) => (
        <section key={c.key} aria-labelledby={`guide-${c.key}`}>
          <h2 id={`guide-${c.key}`} className="text-xl font-extrabold tracking-tight text-slate-900">
            {c.heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{c.lead}</p>
          <ul className="mt-5 grid gap-4">
            {c.slugs.map(getGuide).map((g) => (
              <li key={g.slug}>
                <Link
                  href={pathForGuide(g.slug)}
                  className="block rounded-2xl border border-slate-100 bg-white/80 p-5 shadow-sm shadow-slate-200/50 backdrop-blur transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
                >
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">{g.heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{g.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-10 text-center text-white shadow-lg shadow-indigo-300/40">
        <h2 className="text-2xl font-extrabold tracking-tight">{L.ctaHeading}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">{L.ctaBody}</p>
        <div className="mx-auto mt-6 max-w-xs [&_button]:bg-white [&_button]:text-indigo-700 [&_button]:shadow-sm">
          <StartGuestOrganizerForm label={L.heroCta} />
        </div>
      </section>

      <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-center">
        <Link href="/use" className="text-sm font-semibold text-indigo-600 hover:underline">
          用途別の使い方を見る →
        </Link>
        <Link href={COMPARE_INDEX_PATH} className="text-sm font-semibold text-indigo-600 hover:underline">
          日程調整ツールの比較を見る →
        </Link>
      </p>
    </main>
  );
}
