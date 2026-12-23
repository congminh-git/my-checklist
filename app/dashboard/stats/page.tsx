import { redirect } from "next/navigation";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getChartData, type ChartPeriod } from "@/lib/db/analytics";
import { getTaskGroups } from "@/lib/db/queries";
import {
  addVietnamDays,
  parseVietnamDateParam,
  startOfVietnamDay,
  vietnamDateParam,
} from "@/lib/utils/vietnam-time";
import { DashboardHeader } from "@/components/dashboard/header";
import { AppNav } from "@/components/dashboard/app-nav";
import { ExtraCharts } from "@/components/dashboard/extra-charts";

export const instant = false;

const PERIODS: { value: ChartPeriod; label: string }[] = [
  { value: "week", label: "7 ngày qua" },
  { value: "month", label: "30 ngày qua" },
  { value: "custom", label: "Tùy chỉnh" },
];

function parseDate(value: string | undefined, fallback: Date): Date {
  return parseVietnamDateParam(value) ?? fallback;
}

function dateParam(date: Date): string {
  return vietnamDateParam(date);
}

export default async function StatsPage({
  searchParams,
}: PageProps<"/dashboard/stats">) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const periodParam = typeof params.period === "string" ? params.period : "week";
  const period: ChartPeriod = PERIODS.some((p) => p.value === periodParam)
    ? (periodParam as ChartPeriod)
    : "week";

  const now = new Date();
  const defaultFrom = new Date(now);
  defaultFrom.setDate(defaultFrom.getDate() - (period === "month" ? 29 : 6));
  const from = parseDate(
    typeof params.from === "string" ? params.from : undefined,
    startOfVietnamDay(defaultFrom),
  );
  // "Đến ngày" is inclusive: the user's chosen day is fully counted.
  const toDay = parseDate(
    typeof params.to === "string" ? params.to : undefined,
    startOfVietnamDay(now),
  );
  const to = addVietnamDays(toDay, 1);

  let chart;
  let groups: Awaited<ReturnType<typeof getTaskGroups>> = [];
  try {
    [chart, groups] = await Promise.all([
      getChartData(session.id, period, from, to),
      getTaskGroups(session.id),
    ]);
  } catch (error) {
    console.error("Stats failed:", error);
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Không tải được thống kê lúc này. Vui lòng tải lại trang.
        </p>
      </div>
    );
  }

  const periodHref = (next: ChartPeriod) => {
    const query = new URLSearchParams({ period: next });
    if (next === "custom") {
      query.set("from", dateParam(from));
      query.set("to", dateParam(toDay));
    }
    return `/dashboard/stats?${query.toString()}`;
  };

  const max = Math.max(1, ...chart.points.map((p) => Math.max(p.created, p.completed)));
  const totalShown = Object.values(chart.totals).reduce((sum, n) => sum + n, 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:py-10">
      <DashboardHeader username={session.username} shareGroups={groups} />
      <AppNav active="stats" />

      <div className="mt-6 flex flex-col gap-5">
        <h1 className="flex items-center gap-2 text-lg font-semibold text-indigo-950">
          <BarChart3 className="size-5 text-indigo-600" aria-hidden />
          Thống kê công việc
        </h1>

        <div className="flex flex-wrap gap-2">
          {PERIODS.map((item) => (
            <Link
              key={item.value}
              href={periodHref(item.value)}
              aria-current={period === item.value ? "page" : undefined}
              className={`rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                period === item.value
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-indigo-100 bg-white text-indigo-700 hover:bg-indigo-50"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {period === "custom" ? (
          <form
            action="/dashboard/stats"
            className="grid grid-cols-2 gap-3 rounded-2xl border border-indigo-100 bg-white p-4 sm:grid-cols-3"
          >
            <input type="hidden" name="period" value="custom" />
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              Từ ngày
              <input
                type="date"
                name="from"
                defaultValue={dateParam(from)}
                className="h-10 rounded-xl border border-indigo-200 px-2 text-sm text-slate-700"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              Đến ngày
              <input
                type="date"
                name="to"
                defaultValue={dateParam(toDay)}
                className="h-10 rounded-xl border border-indigo-200 px-2 text-sm text-slate-700"
              />
            </label>
            <button
              type="submit"
              className="h-10 self-end rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Áp dụng
            </button>
          </form>
        ) : null}

        <section aria-label="Tổng quan" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
            <p className="text-xs text-indigo-700">Tổng trong kỳ</p>
            <p className="mt-1 text-2xl font-semibold">{totalShown}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs text-emerald-700">Hoàn thành</p>
            <p className="mt-1 text-2xl font-semibold">{chart.totals.COMPLETED}</p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
            <p className="text-xs text-sky-700">Đang làm</p>
            <p className="mt-1 text-2xl font-semibold">{chart.totals.IN_PROGRESS}</p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
            <p className="text-xs text-red-700">Quá hạn</p>
            <p className="mt-1 text-2xl font-semibold">{chart.overdue}</p>
          </div>
        </section>

        <section
          aria-label="Biểu đồ công việc theo thời gian"
          className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
        >
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded bg-indigo-500" /> Tạo mới
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded bg-emerald-500" /> Hoàn thành
            </span>
          </div>
          {chart.points.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Không có dữ liệu trong khoảng thời gian này.
            </p>
          ) : (
            <div className="flex h-56 items-end gap-1.5 overflow-x-auto pb-1 sm:gap-2">
              {chart.points.map((point, index) => (
                <div
                  key={`${point.label}-${index}`}
                  className="flex h-full min-w-6 flex-1 flex-col items-center justify-end gap-1"
                >
                  <div className="flex min-h-0 flex-1 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/3 rounded-t bg-indigo-500"
                      style={{ height: `${(point.created / max) * 100}%` }}
                      title={`Tạo mới: ${point.created}`}
                    />
                    <div
                      className="w-1/3 rounded-t bg-emerald-500"
                      style={{ height: `${(point.completed / max) * 100}%` }}
                      title={`Hoàn thành: ${point.completed}`}
                    />
                  </div>
                  <span className="max-w-full truncate text-[9px] text-slate-500">
                    {point.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <ExtraCharts chart={chart} />
      </div>
    </div>
  );
}
