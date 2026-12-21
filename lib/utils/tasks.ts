import type { TaskStatus } from "@/lib/db/schema";

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "Cần làm",
  IN_PROGRESS: "Đang làm",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};

export const STATUS_BADGE_CLASSES: Record<TaskStatus, string> = {
  TODO: "bg-slate-100 text-slate-700 border-slate-200",
  IN_PROGRESS: "bg-sky-100 text-sky-800 border-sky-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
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
