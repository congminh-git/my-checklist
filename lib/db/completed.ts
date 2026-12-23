import "server-only";
import { and, desc, eq, gte, isNotNull, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks, type TaskStatus } from "@/lib/db/schema";

export type CompletedTask = {
  id: string;
  title: string;
  status: TaskStatus;
  completedAt: Date;
  groupName: string | null;
};

/** Completed tasks whose completion time falls in [from, to), newest first. */
export async function getRecentlyCompletedTasks(
  userId: string,
  from: Date,
  to: Date,
): Promise<CompletedTask[]> {
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      completedAt: tasks.completedAt,
      groupName: taskGroups.name,
    })
    .from(tasks)
    .leftJoin(taskGroups, eq(tasks.groupId, taskGroups.id))
    .where(
      and(
        eq(tasks.userId, userId),
        isNotNull(tasks.completedAt),
        gte(tasks.completedAt, from),
        lt(tasks.completedAt, to),
        eq(tasks.status, "COMPLETED"),
      ),
    )
    .orderBy(desc(tasks.completedAt));

  return rows.map((row) => ({
    ...row,
    completedAt: row.completedAt!,
    status: row.status as TaskStatus,
  }));
}
