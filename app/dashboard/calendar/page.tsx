import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getTasksWithDeadlines } from "@/lib/db/analytics";
import { getTaskGroups } from "@/lib/db/queries";
import { DashboardHeader } from "@/components/dashboard/header";
import { AppNav } from "@/components/dashboard/app-nav";
import { CalendarGrid } from "@/components/dashboard/calendar-grid";

export const instant = false;

function parseMonth(value: string | undefined): Date {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    const [year, month] = value.split("-").map(Number);
    return new Date(year, month - 1, 1);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function monthParam(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default async function CalendarPage({
  searchParams,
}: PageProps<"/dashboard/calendar">) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const month = parseMonth(
    typeof params.month === "string" ? params.month : undefined,
  );
  const from = new Date(month.getFullYear(), month.getMonth(), 1);
  const to = new Date(month.getFullYear(), month.getMonth() + 1, 1);

  let tasks: Awaited<ReturnType<typeof getTasksWithDeadlines>> = [];
  let groups: Awaited<ReturnType<typeof getTaskGroups>> = [];
  try {
    [tasks, groups] = await Promise.all([
      getTasksWithDeadlines(session.id, from, to),
      getTaskGroups(session.id),
    ]);
  } catch (error) {
    console.error("Calendar failed:", error);
  }

  const prevMonth = new Date(month.getFullYear(), month.getMonth() - 1, 1);
  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:py-10">
      <DashboardHeader username={session.username} shareGroups={groups} />
      <AppNav active="calendar" />

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-lg font-semibold text-indigo-950">
            <CalendarDays className="size-5 text-indigo-600" aria-hidden />
            Lịch công việc
          </h1>
          <div className="flex items-center gap-1">
            <Link
              href={`/dashboard/calendar?month=${monthParam(prevMonth)}`}
              className="flex size-9 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
              aria-label="Tháng trước"
            >
              ←
            </Link>
            <span className="min-w-28 text-center text-sm font-medium text-indigo-700">
              {new Intl.DateTimeFormat("vi-VN", {
                month: "long",
                year: "numeric",
              }).format(month)}
            </span>
            <Link
              href={`/dashboard/calendar?month=${monthParam(nextMonth)}`}
              className="flex size-9 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
              aria-label="Tháng sau"
            >
              →
            </Link>
          </div>
        </div>

        <CalendarGrid month={month} tasks={tasks} />

        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-indigo-200 bg-white/70 p-4 text-center text-sm text-slate-500">
            Không có công việc nào có hạn chót trong tháng này.
          </p>
        ) : null}
      </div>
    </div>
  );
}
