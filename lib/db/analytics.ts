import "server-only";
import { and, asc, eq, gte, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks, type TaskStatus } from "@/lib/db/schema";
import type { SharedGroupIds } from "@/lib/db/queries";

function groupScope(groupIds: SharedGroupIds) {
  if (!groupIds) return [];
  const realIds = groupIds.filter((id) => id !== "NONE");
  const includeUngrouped = groupIds.includes("NONE");
  const parts = [];
  if (realIds.length) parts.push(inArray(tasks.groupId, realIds));
  if (includeUngrouped) parts.push(isNull(tasks.groupId));
  if (!parts.length) return [sql`false`];
  return [parts.length === 1 ? parts[0] : or(...parts)!];
}

export type CalendarTask = {
  id: string;
  title: string;
  deadline: Date;
  status: TaskStatus;
  notes: string | null;
  groupName: string | null;
};

/** All tasks with a deadline in the requested [from, to) range, scoped to user. */
export async function getTasksWithDeadlines(
  userId: string,
  from: Date,
  to: Date,
): Promise<CalendarTask[]> {
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      deadline: tasks.deadline,
      status: tasks.status,
      notes: tasks.notes,
      groupName: taskGroups.name,
    })
    .from(tasks)
    .leftJoin(taskGroups, eq(tasks.groupId, taskGroups.id))
    .where(
      and(
        eq(tasks.userId, userId),
        isNotNull(tasks.deadline),
        gte(tasks.deadline, from),
        lt(tasks.deadline, to),
      ),
    )
    .orderBy(asc(tasks.deadline));

  return rows.map((row) => ({
    ...row,
    deadline: row.deadline!,
    status: row.status as TaskStatus,
  }));
}

export type ChartPeriod = "week" | "month" | "custom";

export type ChartPoint = {
  label: string;
  created: number;
  completed: number;
};

export type ChartGroupName = {
  name: string;
  count: number;
};

export type ChartDeadlinePoint = {
  label: string;
  count: number;
};

export type ChartData = {
  points: ChartPoint[];
  totals: Record<TaskStatus, number>;
  overdue: number;
  completionRate: number;
  groupNames: ChartGroupName[];
  deadlines: ChartDeadlinePoint[];
};

/** Buckets created/completed tasks by day (week) or week (month/custom). */
export async function getChartData(
  userId: string,
  period: ChartPeriod,
  from: Date,
  to: Date,
  sharedGroupIds: SharedGroupIds = null,
): Promise<ChartData> {
  const rows = await db
    .select({
      status: tasks.status,
      createdAt: tasks.createdAt,
      completedAt: tasks.completedAt,
      deadline: tasks.deadline,
      groupName: taskGroups.name,
    })
    .from(tasks)
    .leftJoin(taskGroups, eq(tasks.groupId, taskGroups.id))
    .where(
      and(
        eq(tasks.userId, userId),
        ...groupScope(sharedGroupIds),
        gte(tasks.createdAt, from),
        lt(tasks.createdAt, to),
      ),
    );

  const totals: Record<TaskStatus, number> = {
    TODO: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  let overdue = 0;
  const groupCounts = new Map<string, number>();
  const buckets = new Map<string, ChartPoint>();
  const deadlineBuckets = new Map<string, ChartDeadlinePoint>();

  const labelFor = (date: Date) => {
    if (period === "week") {
      return new Intl.DateTimeFormat("vi-VN", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
      }).format(date);
    }
    const start = new Date(date);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return `Tuần ${new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    }).format(start)}`;
  };

  const keyFor = (date: Date) => {
    if (period === "week") return date.toISOString().slice(0, 10);
    const start = new Date(date);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start.toISOString().slice(0, 10);
  };

  // Seed buckets so empty days/weeks still appear on the charts.
  const cursor = new Date(from);
  while (cursor < to) {
    const key = keyFor(cursor);
    if (!buckets.has(key)) {
      buckets.set(key, { label: labelFor(cursor), created: 0, completed: 0 });
    }
    if (!deadlineBuckets.has(key)) {
      deadlineBuckets.set(key, { label: labelFor(cursor), count: 0 });
    }
    cursor.setDate(cursor.getDate() + (period === "week" ? 1 : 7));
  }

  for (const row of rows) {
    totals[row.status as TaskStatus] += 1;
    const groupName = row.groupName ?? "Chưa phân nhóm";
    groupCounts.set(groupName, (groupCounts.get(groupName) ?? 0) + 1);
    const created = buckets.get(keyFor(new Date(row.createdAt)));
    if (created) created.created += 1;

    if (row.completedAt) {
      const completedKey = keyFor(new Date(row.completedAt));
      const completed = buckets.get(completedKey);
      if (completed) completed.completed += 1;
    } else if (row.deadline && new Date(row.deadline) < new Date()) {
      overdue += 1;
    }

    if (row.deadline) {
      const deadlineKey = keyFor(new Date(row.deadline));
      const deadline = deadlineBuckets.get(deadlineKey);
      if (deadline) deadline.count += 1;
    }
  }

  const countedTotal = Object.values(totals).reduce((sum, n) => sum + n, 0);
  const completionRate = countedTotal
    ? Math.round((totals.COMPLETED / countedTotal) * 100)
    : 0;

  return {
    points: [...buckets.values()],
    totals,
    overdue,
    completionRate,
    groupNames: [...groupCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    deadlines: [...deadlineBuckets.values()],
  };
}
