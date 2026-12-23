/** Helpers for Vietnam local days (UTC+7). Vercel cron uses UTC. */

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Start of the Vietnam-local day containing `date`, returned as a UTC Date. */
export function startOfVietnamDay(date: Date): Date {
  const shifted = new Date(date.getTime() + VIETNAM_OFFSET_MS);
  const utcMidnight = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  );
  return new Date(utcMidnight - VIETNAM_OFFSET_MS);
}

/** Add whole Vietnam-local days to a date. */
export function addVietnamDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Range [start, end) of the current Vietnam-local day. */
export function todayRangeVietnam(now = new Date()): { from: Date; to: Date } {
  const from = startOfVietnamDay(now);
  return { from, to: addVietnamDays(from, 1) };
}

/** Range [today, today + days) in Vietnam local time. */
export function upcomingRangeVietnam(
  days: number,
  now = new Date(),
): { from: Date; to: Date } {
  const from = startOfVietnamDay(now);
  return { from, to: addVietnamDays(from, days) };
}

/** Range [today - (days - 1), tomorrow) in Vietnam local time, for "recent" lists. */
export function lastDaysRangeVietnam(
  days: number,
  now = new Date(),
): { from: Date; to: Date } {
  const today = startOfVietnamDay(now);
  return { from: addVietnamDays(today, -(days - 1)), to: addVietnamDays(today, 1) };
}

/** Parse a `YYYY-MM-DD` date-input value as the start of that Vietnam day. */
export function parseVietnamDateParam(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `YYYY-MM-DD` for a date in Vietnam time, for date inputs. */
export function vietnamDateParam(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

/** Format a date for display in Vietnam local time. */
export function formatVietnamDay(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** Short label like "Hôm nay", "Ngày mai", or "dd/mm". */
export function relativeDayLabel(date: Date, now = new Date()): string {
  const today = startOfVietnamDay(now);
  const target = startOfVietnamDay(date);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return "Hôm nay";
  if (diff === 1) return "Ngày mai";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

/** Vietnam-local hour:minute text for a deadline. */
export function formatVietnamTime(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
