import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getTaskGroups,
  getTaskStats,
  getTasksForUser,
  type GroupFilter,
  type TaskFilter,
  type TaskGroupWithCount,
  type TaskStats,
} from "@/lib/db/queries";
import type { Task } from "@/lib/db/schema";
import { DashboardHeader } from "@/components/dashboard/header";
import { AppNav } from "@/components/dashboard/app-nav";
import { TaskStatsCards } from "@/components/tasks/task-stats";
import { TaskFilterSelects } from "@/components/tasks/task-filter-selects";
import { TaskBoard } from "@/components/tasks/task-board";
import { GroupManager } from "@/components/groups/group-manager";
import { getUpcomingTasks } from "@/lib/db/upcoming";
import { upcomingRangeVietnam } from "@/lib/utils/vietnam-time";

// Auth-gated and reads live data per request.
export const instant = false;

const VALID_FILTERS: TaskFilter[] = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "OVERDUE",
];

type DashboardData =
  | {
      ok: true;
      tasks: Task[];
      stats: TaskStats;
      groups: TaskGroupWithCount[];
      upcoming: Awaited<ReturnType<typeof getUpcomingTasks>>;
    }
  | { ok: false };

async function loadDashboard(
  userId: string,
  filter: TaskFilter,
  groupFilter: GroupFilter,
): Promise<DashboardData> {
  try {
    const range = upcomingRangeVietnam(4);
    const [tasks, stats, groups, upcoming] = await Promise.all([
      getTasksForUser(userId, filter, groupFilter),
      getTaskStats(userId),
      getTaskGroups(userId),
      getUpcomingTasks(userId, range.from, range.to),
    ]);
    return { ok: true, tasks, stats, groups, upcoming };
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
  const rawFilter = typeof params.filter === "string" ? params.filter : "ALL";
  const filter: TaskFilter = VALID_FILTERS.includes(rawFilter as TaskFilter)
    ? (rawFilter as TaskFilter)
    : "ALL";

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

  const data = await loadDashboard(session.id, filter, groupFilter);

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
        filter={filter}
        group={groupFilter}
        upcomingTasks={data.upcoming}
        shareGroups={data.groups}
      />
      <AppNav active="list" />

      <div className="mt-2 flex flex-col gap-5">
        <TaskStatsCards stats={data.stats} />
        <GroupManager groups={data.groups} />
        <TaskFilterSelects
          status={filter}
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
