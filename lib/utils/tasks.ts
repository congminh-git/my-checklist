import type { TaskStatus } from "@/lib/db/schema";

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "Cần làm",
  IN_PROGRESS: "Đang làm",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};

/** Strong, high-contrast pills used on task cards. */
export const STATUS_BADGE_CLASSES: Record<TaskStatus, string> = {
  TODO: "bg-amber-100 text-amber-900 border-amber-300",
  IN_PROGRESS: "bg-sky-100 text-sky-900 border-sky-300",
  COMPLETED: "bg-emerald-100 text-emerald-900 border-emerald-300",
  CANCELLED: "bg-rose-100 text-rose-900 border-rose-300",
};

/** Small dot colour shown inside a status badge. */
export const STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  TODO: "bg-amber-500",
  IN_PROGRESS: "bg-sky-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-rose-500",
};

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function isOverdue(
  deadline: Date | string | null,
  status: TaskStatus,
): boolean {
  if (!deadline) return false;
  if (status === "COMPLETED" || status === "CANCELLED") return false;
  const date = typeof deadline === "string" ? new Date(deadline) : deadline;
  return date.getTime() < Date.now();
}

/** Stable sort: active first, nearest deadline first, then newest created. */
export function taskSortRank(status: TaskStatus): number {
  return status === "COMPLETED" || status === "CANCELLED" ? 1 : 0;
}
