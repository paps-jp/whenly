import { prisma } from "@/lib/prisma";

// メンテナンスのお知らせ。管理画面で設定し、Setting テーブル(key = "maintenance")に JSON で保存する。
// 実際に画面へ出すのは Cloudflare の Worker(cloudflare/maintenance-worker)。Worker は
// /api/maintenance-notice からこの値を取り込んで Cloudflare 側(KV)に控えを持つので、
// このサーバーが止まっているあいだもお知らせを表示できる。

export const NOTICE_KINDS = ["power", "maintenance", "update", "incident"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export const NOTICE_KIND_LABELS: Record<NoticeKind, string> = {
  power: "電源工事",
  maintenance: "メンテナンス",
  update: "システム更新",
  incident: "障害",
};

export type MaintenanceNotice = {
  enabled: boolean;
  kind: NoticeKind;
  // ISO 8601(UTC)。未設定は null。
  start: string | null;
  end: string | null;
};

export const EMPTY_NOTICE: MaintenanceNotice = {
  enabled: false,
  kind: "maintenance",
  start: null,
  end: null,
};

const SETTING_KEY = "maintenance";
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function isNoticeKind(value: unknown): value is NoticeKind {
  return typeof value === "string" && (NOTICE_KINDS as readonly string[]).includes(value);
}

function toIso(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function parseNotice(raw: string | null | undefined): MaintenanceNotice {
  if (!raw) return EMPTY_NOTICE;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    return {
      enabled: v.enabled === true,
      kind: isNoticeKind(v.kind) ? v.kind : "maintenance",
      start: toIso(v.start),
      end: toIso(v.end),
    };
  } catch {
    return EMPTY_NOTICE;
  }
}

export async function getMaintenanceNotice(): Promise<MaintenanceNotice> {
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
  return parseNotice(row?.value);
}

export async function setMaintenanceNotice(notice: MaintenanceNotice): Promise<void> {
  const value = JSON.stringify(notice);
  await prisma.setting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value },
    update: { value },
  });
}

// <input type="datetime-local"> の値("2026-12-23T09:00")を日本時間として読み、ISO 8601(UTC)にする。
export function jstInputToIso(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const ms = Date.UTC(y, mo - 1, d, h, mi) - JST_OFFSET_MS;
  const date = new Date(ms);
  // 2月30日のような存在しない日付は、組み立て直すと別の日になるので弾く。
  const back = new Date(ms + JST_OFFSET_MS);
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || back.getUTCHours() !== h) return null;
  return date.toISOString();
}

// ISO 8601 を、日本時間の <input type="datetime-local"> 用の値にする。
export function isoToJstInput(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  return new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 16);
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

// 管理画面での表示用。例: 12月23日(水) 9:00
export function formatJst(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const d = new Date(ms + JST_OFFSET_MS);
  const hh = d.getUTCHours();
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${WEEKDAYS[d.getUTCDay()]}) ${hh}:${mm}`;
}

export type NoticePhase = "off" | "upcoming" | "ongoing" | "ended";

// いま何が表示されている状態か。Worker 側の判定(src/index.js の phaseOf)と同じ区切り。
export function noticePhase(notice: MaintenanceNotice, now: number = Date.now()): NoticePhase {
  if (!notice.enabled || !notice.start || !notice.end) return "off";
  const start = Date.parse(notice.start);
  const end = Date.parse(notice.end);
  if (now >= end) return "ended";
  return now >= start ? "ongoing" : "upcoming";
}
