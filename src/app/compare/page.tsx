import Link from "next/link";
import type { Metadata } from "next";
import { StartGuestOrganizerForm } from "@/components/StartGuestOrganizerForm";
import { IconBadge } from "@/components/Icons";
import { comparePagesForLocale, getCompareLabels } from "@/lib/compare";
import {
  COMPARE_INDEX_PATH,
  EYECATCH_SIZE,
  GUIDE_INDEX_PATH,
  eyecatchPath,
  getMessages,
  pathForCompare,
} from "@/lib/i18n";

const baseUrl = process.env.APP_BASE_URL ?? "https://whenly.paps.jp";

const TITLE = "無料の日程調整ツール比較｜調整さん・伝助・LINEスケジュール・whenlyの違い";
const DESCRIPTION =
  "無料で使える日程調整・出欠表ツール4つ(調整さん、伝助、LINEスケジュール、whenly)を、ログインの要否、時間帯候補、回答の選択肢、承認制、参加者名の非表示、対応言語で比較。場面別の選び方も紹介します。";
const HEADING = "無料の日程調整ツールを比較";

// 各比較ページ(src/lib/compare/ja.ts)の内容を 1 枚にまとめた表。
// 個別ページの記述を変えたら、ここも合わせて直す。
const TOOLS = ["whenly", "調整さん", "伝助", "LINEスケジュール"] as const;

const ROWS: readonly (readonly [string, string, string, string, string])[] = [
  ["料金", "○ 無料", "○ 無料", "○ 無料", "○ 無料"],
  ["必要なアカウント", "○ 不要", "○ 不要", "○ 不要", "× LINEアカウントが必要"],
  ["候補の時間帯", "○ 日付ごとに設定", "△ 候補欄に文字で書く", "△ 候補欄に文字で書く", "△ 日付単位"],
  ["回答の選択肢", "○ 最大10個まで変更可", "× ○△×で固定", "× ○△×で固定(コメント欄あり)", "× ○△×で固定"],
  ["閲覧・回答の制限", "○ 承認制", "△ 回答保護・回答締切", "○ パスワード", "× なし(トークの参加者が回答)"],
  ["参加者名の非表示", "○ できる", "× できない", "× できない", "× できない"],
  ["印刷", "○ A4で印刷", "○ CSVダウンロード・ブラウザ印刷", "△ ブラウザの印刷機能", "× なし"],
  ["回答の通知", "× なし(URLを開いて確認)", "○ メール(会員)・アプリ", "○ 更新通知メール", "− 公式ガイドに記載なし"],
  ["対応言語", "○ 12言語", "△ 日本語・英語", "× 日本語のみ", "△ LINEアプリの表示言語"],
];

const CHOICES: readonly { readonly when: string; readonly tool: string }[] = [
  {
    when: "全員が同じLINEグループにいて、日付だけ手早く決めたい",
    tool: "LINEスケジュール",
  },
  {
    when: "参加者が使い慣れた画面で、説明なしに回答してもらいたい",
    tool: "調整さん",
  },
  {
    when: "回答の締切や日程の確定を出欠表の上で管理したい、スマホアプリで使いたい",
    tool: "調整さん",
  },
  {
    when: "回答や更新のたびにメールで通知を受け取りたい、パスワードで保護したい",
    tool: "伝助",
  },
  {
    when: "同じ日の中で時間帯を分けて聞きたい、回答の選択肢を自分たちの言葉にしたい",
    tool: "whenly",
  },
  {
    when: "参加者名を伏せたい、主催者が承認した人だけにしたい",
    tool: "whenly",
  },
  {
    when: "LINEを使っていない人や、日本語以外の参加者がいる",
    tool: "whenly",
  },
];

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | whenly` },
  description: DESCRIPTION,
  alternates: { canonical: COMPARE_INDEX_PATH },
  openGraph: {
    url: COMPARE_INDEX_PATH,
    title: `${TITLE} | whenly`,
    description: DESCRIPTION,
    images: [{ url: eyecatchPath("ja"), ...EYECATCH_SIZE, alt: HEADING }],
  },
};

const linkCardClass =
  "flex items-center gap-3 rounded-xl border border-slate-100 bg-white/80 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50";

// 日程調整ツール比較のまとめページ(日本語のみ)。個別の比較ページへの入口を兼ねる。
export default function CompareIndexPage() {
  const L = getMessages("ja").landing;
  const T = getCompareLabels("ja");
  const pagesJa = comparePagesForLocale("ja");
  const pagesEn = comparePagesForLocale("en");

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "whenly", item: `${baseUrl}/` },
        { "@type": "ListItem", position: 2, name: HEADING, item: `${baseUrl}${COMPARE_INDEX_PATH}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: HEADING,
      numberOfItems: pagesJa.length,
      itemListElement: pagesJa.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.heading,
        url: `${baseUrl}${pathForCompare(p.slug)}`,
      })),
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-14 px-4 py-12">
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
          <li className="text-slate-600">{T.breadcrumb}</li>
        </ol>
      </nav>

      <section className="text-center">
        <IconBadge name="scale" className="mx-auto h-14 w-14 rounded-2xl" />
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">{HEADING}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-start text-sm leading-relaxed text-slate-600 sm:text-base">
          「候補日を並べたURLを送り、参加者に○△×で答えてもらう」タイプの無料ツールは、どれも基本の使い方は同じです。違いが出るのは、アカウントの要否、時間帯の扱い、回答の選択肢、参加者を制限する方法、参加者名の見せ方です。日本でよく使われている調整さん・伝助・LINEスケジュールと、whenlyを並べて比較しました。
        </p>
      </section>

      {/* まとめ表 */}
      <section>
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          4つのツールの機能比較
        </h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white/80 shadow-sm shadow-slate-200/50 backdrop-blur">
          <table className="w-full min-w-[720px] text-start text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-xs text-slate-500">
                <th scope="col" className="px-4 py-3 text-start font-semibold">
                  {T.feature}
                </th>
                {TOOLS.map((tool, i) => (
                  <th
                    key={tool}
                    scope="col"
                    className={`px-4 py-3 text-start font-semibold ${i === 0 ? "text-indigo-700" : ""}`}
                  >
                    {tool}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ROWS.map(([feature, ...cells]) => (
                <tr key={feature} className="align-top">
                  <th scope="row" className="px-4 py-3 text-start font-semibold text-slate-800">
                    {feature}
                  </th>
                  {cells.map((cell, i) => (
                    <td key={i} className={`px-4 py-3 ${i === 0 ? "text-slate-700" : "text-slate-600"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">{T.disclaimer}</p>
      </section>

      {/* 場面別の選び方 */}
      <section>
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          場面別の選び方
        </h2>
        <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white/80 shadow-sm shadow-slate-200/50 backdrop-blur">
          {CHOICES.map((c) => (
            <li key={c.when} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <span className="text-sm leading-relaxed text-slate-700">{c.when}</span>
              <span
                className={`shrink-0 text-sm font-bold ${c.tool === "whenly" ? "text-indigo-700" : "text-slate-900"}`}
              >
                → {c.tool}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          どのツールも無料なので、迷ったら実際に候補日を1つ登録して、画面の見やすさを比べてみるのが確実です。
        </p>
      </section>

      {/* 個別の比較ページ */}
      <section>
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          ツールごとの詳しい比較
        </h2>
        <ul className="mt-6 grid gap-2 sm:grid-cols-2">
          {pagesJa.map((p) => (
            <li key={p.slug}>
              <Link href={pathForCompare(p.slug)} className={linkCardClass}>
                <IconBadge name="scale" className="h-8 w-8 shrink-0 rounded-lg" />
                {p.heading}
                <span aria-hidden="true" className="ms-auto text-indigo-400">→</span>
              </Link>
            </li>
          ))}
          {pagesEn.map((p) => (
            <li key={p.slug}>
              <Link href={pathForCompare(p.slug)} hrefLang="en" lang="en" className={linkCardClass}>
                <IconBadge name="scale" className="h-8 w-8 shrink-0 rounded-lg" />
                {p.heading} (English)
                <span aria-hidden="true" className="ms-auto text-indigo-400">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* CTA */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-10 text-center text-white shadow-lg shadow-indigo-300/40">
        <h2 className="text-2xl font-extrabold tracking-tight">{T.ctaHeading}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">{T.ctaBody}</p>
        <div className="mx-auto mt-6 max-w-xs [&_button]:bg-white [&_button]:text-indigo-700 [&_button]:shadow-sm">
          <StartGuestOrganizerForm label={T.cta} />
        </div>
      </section>

      <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-center">
        <Link href="/use" className="text-sm font-semibold text-indigo-600 hover:underline">
          用途別の使い方を見る →
        </Link>
        <Link href={GUIDE_INDEX_PATH} className="text-sm font-semibold text-indigo-600 hover:underline">
          幹事・日程調整ガイドを読む →
        </Link>
      </p>
    </main>
  );
}
