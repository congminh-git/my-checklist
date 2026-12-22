import "server-only";
import { and, asc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups, tasks, type TaskStatus } from "@/lib/db/schema";

export type UpcomingTask = {
  id: string;
  title: string;
  status: TaskStatus;
  deadline: Date;
  groupName: string | null;
};

/** Tasks due within [from, to), scoped to the signed-in user. */
export async function getUpcomingTasks(
  userId: string,
  from: Date,
  to: Date,
): Promise<UpcomingTask[]> {
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      deadline: tasks.deadline,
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
        sql`${tasks.status} NOT IN ('COMPLETED', 'CANCELLED')`,
      ),
    )
    .orderBy(asc(tasks.deadline));

  return rows.map((row) => ({
    ...row,
    deadline: row.deadline!,
    status: row.status as TaskStatus,
  }));
}
