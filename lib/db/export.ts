import "server-only";
import { and, asc, eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks, type TaskStatus } from "@/lib/db/schema";
import type { GroupFilter } from "@/lib/db/queries";
import type { TaskFilter, TaskFilters } from "@/lib/utils/task-filters";

/** Tasks for a user, optionally scoped by the dashboard filters, for export. */
export async function getTasksForExport(
  userId: string,
  filter: TaskFilter | TaskFilters = "ALL",
  groupFilter: GroupFilter = "ALL",
) {
  const filters: TaskFilters = Array.isArray(filter) ? filter : [filter];
  const conditions = [eq(tasks.userId, userId)];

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
    conditions.push(sql`${tasks.groupId} IS NULL`);
  } else if (groupFilter !== "ALL") {
    conditions.push(
      sql`${tasks.groupId} = ${groupFilter} AND ${taskGroups.userId} = ${userId}`,
    );
  }

  return db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      notes: tasks.notes,
      deadline: tasks.deadline,
      completedAt: tasks.completedAt,
      createdAt: tasks.createdAt,
      groupName: taskGroups.name,
    })
    .from(tasks)
    .leftJoin(taskGroups, eq(tasks.groupId, taskGroups.id))
    .where(
      and(
        ...conditions,
        sql`(${taskGroups.id} IS NULL OR ${taskGroups.userId} = ${userId})`,
      ),
    )
    .orderBy(
      asc(taskGroups.name),
      sql`CASE WHEN ${tasks.status} IN ('COMPLETED', 'CANCELLED') THEN 1 ELSE 0 END`,
      sql`${tasks.deadline} ASC NULLS LAST`,
      asc(tasks.createdAt),
    );
}
