import { getMaintenanceNotice } from "@/lib/maintenance-notice";

// メンテナンスのお知らせを JSON で返す。Cloudflare の Worker(cloudflare/maintenance-worker)が
// ここから取り込んで Cloudflare 側に控えを持ち、このサーバーが止まっているあいだも表示する。
// 中身は「表示するかどうか・種別・開始と終了の時刻」だけで、公開ページにそのまま出る情報。
export const dynamic = "force-dynamic";

export async function GET() {
  const notice = await getMaintenanceNotice();
  return Response.json(notice, { headers: { "Cache-Control": "no-store" } });
}
