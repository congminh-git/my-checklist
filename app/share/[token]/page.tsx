import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, CheckSquare, Eye, User } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getChartData } from "@/lib/db/analytics";
import {
  getTaskGroups,
  getTaskStats,
  getTasksForUser,
  type GroupFilter,
} from "@/lib/db/queries";
import { parseTaskFilters, taskFiltersParam } from "@/lib/utils/task-filters";
import {
  addVietnamDays,
  parseVietnamDateParam,
  startOfVietnamDay,
  vietnamDateParam,
} from "@/lib/utils/vietnam-time";
import { resolveShareToken } from "@/lib/db/share";
import { TaskStatsCards } from "@/components/tasks/task-stats";
import { TaskFilterSelects } from "@/components/tasks/task-filter-selects";
import { SharedTaskList } from "@/components/share/shared-task-list";
import { ExtraCharts } from "@/components/dashboard/extra-charts";

export const instant = false;

function parseDate(value: string | undefined, fallback: Date): Date {
  return parseVietnamDateParam(value) ?? fallback;
}

/** Input value for the "to" field shows the inclusive last day. */
function dateParam(date: Date): string {
  return vietnamDateParam(date);
}

/** Exclusive upper bound: the day after the inclusive "to" date. */
function endOfInclusiveDay(date: Date): Date {
  return addVietnamDays(startOfVietnamDay(date), 1);
}

export default async function SharedBoardPage({
  params,
  searchParams,
}: PageProps<"/share/[token]">) {
  const { token } = await params;
  const owner = await resolveShareToken(token);
  if (!owner) notFound();
  const sharedGroupIds = owner.sharedGroupIds;

  const query = await searchParams;
  const filters = parseTaskFilters(
    typeof query.filter === "string" || Array.isArray(query.filter)
      ? query.filter
      : undefined,
  );

  const rawGroup = typeof query.group === "string" ? query.group : "ALL";
  let groupFilter: GroupFilter = "ALL";
  if (rawGroup === "NONE") {
    groupFilter = "NONE";
  } else if (
    rawGroup !== "ALL" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      rawGroup,
    )
  ) {
    groupFilter = rawGroup;
  }

  const now = new Date();
  const defaultFrom = new Date(now);
  defaultFrom.setDate(defaultFrom.getDate() - 29);
  const from = parseDate(
    typeof query.from === "string" ? query.from : undefined,
    startOfVietnamDay(defaultFrom),
  );
  // "Đến ngày" is inclusive: the user's chosen day is fully counted.
  const toDay = parseDate(
    typeof query.to === "string" ? query.to : undefined,
    startOfVietnamDay(new Date()),
  );
  const to = endOfInclusiveDay(toDay);

  const [tasks, stats, groups, chart] = await Promise.all([
    getTasksForUser(owner.userId, filters, groupFilter, sharedGroupIds),
    getTaskStats(owner.userId, sharedGroupIds),
    getTaskGroups(owner.userId),
    getChartData(owner.userId, "month", from, to, sharedGroupIds),
  ]);
  const sharedGroups = groups.filter(
    (group) => !sharedGroupIds || sharedGroupIds.includes(group.id),
  );

  const session = await getSession();
  const isOwner = session?.id === owner.userId;
  const basePath = `/share/${encodeURIComponent(token)}`;
  const validGroup =
    groupFilter === "ALL" ||
    groupFilter === "NONE" ||
    sharedGroups.some((group) => group.id === groupFilter);
  const visibleTasks = validGroup ? tasks : [];
  const totalShown = Object.values(chart.totals).reduce((sum, n) => sum + n, 0);
  const max = Math.max(
    1,
    ...chart.points.map((point) => Math.max(point.created, point.completed)),
  );
  const rangeHref = (nextFrom: Date, nextTo: Date) => {
    const params = new URLSearchParams();
    const statusParam = taskFiltersParam(filters);
    if (statusParam) params.set("filter", statusParam);
    if (groupFilter !== "ALL") params.set("group", groupFilter);
    params.set("from", dateParam(nextFrom));
    params.set("to", dateParam(nextTo));
    return `${basePath}?${params.toString()}`;
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
            <CheckSquare className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-indigo-950 sm:text-2xl">
              My Tasks
            </h1>
            <p className="flex items-center gap-1.5 truncate text-xs text-indigo-700">
              <User className="size-3.5" aria-hidden />
              Bảng công việc của {owner.username}
            </p>
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
          <Eye className="size-3.5" aria-hidden />
          Chỉ xem
        </span>
      </header>

      {isOwner ? (
        <Link
          href="/dashboard"
          className="mt-4 w-fit rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
        >
          ← Về bảng của tôi
        </Link>
      ) : null}

      <div className="mt-6 flex flex-col gap-5">
        <TaskStatsCards stats={stats} />

        <section aria-label="Thống kê" className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-indigo-950">
            <BarChart3 className="size-5 text-indigo-600" aria-hidden />
            Thống kê công việc
          </h2>

          <form
            action={basePath}
            className="grid grid-cols-2 gap-3 rounded-2xl border border-indigo-100 bg-white p-4 sm:grid-cols-3"
          >
            {taskFiltersParam(filters) ? (
              <input type="hidden" name="filter" value={taskFiltersParam(filters)} />
            ) : null}
            {groupFilter !== "ALL" ? (
              <input type="hidden" name="group" value={groupFilter} />
            ) : null}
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

          <div className="flex flex-wrap gap-2">
            {[
              { label: "30 ngày qua", days: 29 },
              { label: "7 ngày qua", days: 6 },
            ].map(({ label, days }) => {
              const nextTo = startOfVietnamDay(now);
              const nextFrom = addVietnamDays(nextTo, -days);
              const href = rangeHref(nextFrom, nextTo);
              const active = dateParam(from) === dateParam(nextFrom);
              return (
                <Link
                  key={label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-indigo-100 bg-white text-indigo-700 hover:bg-indigo-50"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>

          <section
            aria-label="Tổng quan trong kỳ"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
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
                    <div className="flex min-h-0 w-full flex-1 items-end justify-center gap-0.5">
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
        </section>

        <div className="border-t border-indigo-100 pt-5">
          <h2 className="mb-3 text-base font-semibold text-indigo-950">
            Danh sách công việc
          </h2>
          <TaskFilterSelects
            status={filters}
            group={groupFilter}
            groups={sharedGroups}
            basePath={basePath}
          />
          <div className="mt-4">
            <SharedTaskList
              tasks={visibleTasks}
              groups={sharedGroups.map(({ id, name }) => ({ id, name }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
