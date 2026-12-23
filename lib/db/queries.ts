import "server-only";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks, type TaskStatus } from "@/lib/db/schema";
import type { TaskFilter, TaskFilters } from "@/lib/utils/task-filters";

export type { TaskFilter, TaskFilters } from "@/lib/utils/task-filters";

/** "ALL" = every group, "NONE" = ungrouped, or a task_groups.id. */
export type GroupFilter = "ALL" | "NONE" | string;

export type TaskStats = {
  total: number;
  TODO: number;
  IN_PROGRESS: number;
  COMPLETED: number;
  CANCELLED: number;
  overdue: number;
};

export type TaskGroupWithCount = {
  id: string;
  name: string;
  description: string | null;
  taskCount: number;
};

export async function getTaskGroups(
  userId: string,
): Promise<TaskGroupWithCount[]> {
  return db
    .select({
      id: taskGroups.id,
      name: taskGroups.name,
      description: taskGroups.description,
      taskCount: sql<number>`count(${tasks.id})::int`,
    })
    .from(taskGroups)
    .leftJoin(tasks, eq(tasks.groupId, taskGroups.id))
    .where(eq(taskGroups.userId, userId))
    .groupBy(taskGroups.id)
    .orderBy(asc(taskGroups.name));
}

/** Group ids allowed on a public share link; null means every group. */
export type SharedGroupIds = string[] | null;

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

export async function getTaskStats(
  userId: string,
  groupIds: SharedGroupIds = null,
): Promise<TaskStats> {
  const rows = await db
    .select({
      status: tasks.status,
      count: sql<number>`count(*)::int`,
    })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), ...groupScope(groupIds)))
    .groupBy(tasks.status);

  const stats: TaskStats = {
    total: 0,
    TODO: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    overdue: 0,
  };

  for (const row of rows) {
    stats.total += row.count;
    if (row.status in stats) {
      stats[row.status as keyof Omit<TaskStats, "total" | "overdue">] = row.count;
    }
  }

  const [overdue] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        ...groupScope(groupIds),
        sql`${tasks.deadline} IS NOT NULL`,
        sql`${tasks.deadline} < now()`,
        sql`${tasks.status} NOT IN ('COMPLETED', 'CANCELLED')`,
      ),
    );
  stats.overdue = overdue?.count ?? 0;

  return stats;
}

export async function getTasksForUser(
  userId: string,
  filter: TaskFilter | TaskFilters = "ALL",
  groupFilter: GroupFilter = "ALL",
  sharedGroupIds: SharedGroupIds = null,
) {
  const filters: TaskFilters = Array.isArray(filter) ? filter : [filter];
  const conditions = [eq(tasks.userId, userId), ...groupScope(sharedGroupIds)];

  if (!filters.includes("ALL")) {
    const parts = filters.map((value) => {
      if (value === "OVERDUE") {
        return sql`(${tasks.deadline} IS NOT NULL AND ${tasks.deadline} < now() AND ${tasks.status} NOT IN ('COMPLETED', 'CANCELLED'))`;
      }
      return eq(tasks.status, value as TaskStatus);
    });
    conditions.push(parts.length === 1 ? parts[0] : or(...parts)!);
  }

  if (groupFilter === "NONE") {
    conditions.push(isNull(tasks.groupId));
  } else if (groupFilter !== "ALL") {
    conditions.push(eq(tasks.groupId, groupFilter));
  }

  return db
    .select()
    .from(tasks)
    .where(and(...conditions))
    .orderBy(
      sql`${tasks.deadline} ASC NULLS LAST`,
      sql`CASE WHEN ${tasks.status} IN ('COMPLETED', 'CANCELLED') THEN 1 ELSE 0 END`,
      asc(tasks.createdAt),
    );
}
