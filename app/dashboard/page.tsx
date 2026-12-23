import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getTaskGroups,
  getTaskStats,
  getTasksForUser,
  type GroupFilter,
  type TaskGroupWithCount,
  type TaskStats,
} from "@/lib/db/queries";
import {
  parseTaskFilters,
  taskFiltersParam,
  type TaskFilters,
} from "@/lib/utils/task-filters";
import type { Task } from "@/lib/db/schema";
import { DashboardHeader } from "@/components/dashboard/header";
import { AppNav } from "@/components/dashboard/app-nav";
import { TaskStatsCards } from "@/components/tasks/task-stats";
import { TaskFilterSelects } from "@/components/tasks/task-filter-selects";
import { TaskBoard } from "@/components/tasks/task-board";
import { GroupManager } from "@/components/groups/group-manager";
import { getUpcomingTasks } from "@/lib/db/upcoming";
import { getRecentlyCompletedTasks } from "@/lib/db/completed";
import { upcomingRangeVietnam, lastDaysRangeVietnam } from "@/lib/utils/vietnam-time";

// Auth-gated and reads live data per request.
export const instant = false;

type DashboardData =
  | {
      ok: true;
      tasks: Task[];
      stats: TaskStats;
      groups: TaskGroupWithCount[];
      upcoming: Awaited<ReturnType<typeof getUpcomingTasks>>;
      completed: Awaited<ReturnType<typeof getRecentlyCompletedTasks>>;
    }
  | { ok: false };

async function loadDashboard(
  userId: string,
  filters: TaskFilters,
  groupFilter: GroupFilter,
): Promise<DashboardData> {
  try {
    const range = upcomingRangeVietnam(4);
    const completedRange = lastDaysRangeVietnam(7);
    const [tasks, stats, groups, upcoming, completed] = await Promise.all([
      getTasksForUser(userId, filters, groupFilter),
      getTaskStats(userId),
      getTaskGroups(userId),
      getUpcomingTasks(userId, range.from, range.to),
      getRecentlyCompletedTasks(userId, completedRange.from, completedRange.to),
    ]);
    return { ok: true, tasks, stats, groups, upcoming, completed };
  } catch (error) {
    console.error("Dashboard failed:", error);
    return { ok: false };
  }
}

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const filters = parseTaskFilters(
    typeof params.filter === "string" || Array.isArray(params.filter)
      ? params.filter
      : undefined,
  );

  const rawGroup = typeof params.group === "string" ? params.group : "ALL";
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

  const data = await loadDashboard(session.id, filters, groupFilter);

  if (!data.ok) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Không tải được công việc lúc này. Vui lòng tải lại trang.
        </p>
      </div>
    );
  }

  // A group id from the URL that isn't owned by this user yields no tasks.
  const groupExists =
    groupFilter === "ALL" ||
    groupFilter === "NONE" ||
    data.groups.some((group) => group.id === groupFilter);
  const visibleTasks = groupExists ? data.tasks : [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:py-10">
      <DashboardHeader
        username={session.username}
        filter={taskFiltersParam(filters)}
        group={groupFilter}
        upcomingTasks={data.upcoming}
        completedTasks={data.completed}
        shareGroups={data.groups}
      />
      <AppNav active="list" />

      <div className="mt-2 flex flex-col gap-5">
        <TaskStatsCards stats={data.stats} />
        <GroupManager groups={data.groups} />
        <TaskFilterSelects
          status={filters}
          group={groupFilter}
          groups={data.groups}
        />
        <TaskBoard
          tasks={visibleTasks}
          groups={data.groups.map(({ id, name }) => ({ id, name }))}
        />
      </div>
    </div>
  );
}
