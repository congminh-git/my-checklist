import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks } from "@/lib/db/schema";
import type { GroupFilter, TaskFilter } from "@/lib/db/queries";

/** Tasks for a user, optionally scoped by the dashboard filters, for export. */
export async function getTasksForExport(
  userId: string,
  filter: TaskFilter = "ALL",
  groupFilter: GroupFilter = "ALL",
) {
  const conditions = [eq(tasks.userId, userId)];

  if (filter === "OVERDUE") {
    conditions.push(
      sql`${tasks.deadline} IS NOT NULL`,
      sql`${tasks.deadline} < now()`,
      sql`${tasks.status} NOT IN ('COMPLETED', 'CANCELLED')`,
    );
  } else if (filter !== "ALL") {
    conditions.push(eq(tasks.status, filter));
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
