import "server-only";
import { and, asc, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  pushSubscriptions,
  taskGroups,
  tasks,
  users,
  type TaskStatus,
} from "@/lib/db/schema";

/** Upsert a browser PushSubscription for the signed-in user. */
export async function savePushSubscription(
  userId: string,
  subscription: { endpoint: string; p256dh: string; auth: string },
): Promise<void> {
  await db
    .insert(pushSubscriptions)
    .values({
      userId,
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      enabled: true,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        enabled: true,
        updatedAt: new Date(),
      },
    });
}

/** Disable (but keep) a subscription when the user turns push off. */
export async function disablePushSubscription(
  userId: string,
  endpoint: string,
): Promise<void> {
  await db
    .update(pushSubscriptions)
    .set({ enabled: false, updatedAt: new Date() })
    .where(
      and(
        eq(pushSubscriptions.userId, userId),
        eq(pushSubscriptions.endpoint, endpoint),
      ),
    );
}

export type PushSubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

/** All enabled subscriptions, joined with their owner for cron delivery. */
export async function getEnabledPushSubscriptions(): Promise<
  (PushSubscriptionRow & { userId: string; username: string })[]
> {
  const rows = await db
    .select({
      userId: pushSubscriptions.userId,
      username: users.username,
      endpoint: pushSubscriptions.endpoint,
      keys: pushSubscriptions.keys,
    })
    .from(pushSubscriptions)
    .innerJoin(users, eq(users.id, pushSubscriptions.userId))
    .where(eq(pushSubscriptions.enabled, true));

  return rows.map((row) => ({
    userId: row.userId,
    username: row.username,
    endpoint: row.endpoint,
    p256dh: row.keys.p256dh,
    auth: row.keys.auth,
  }));
}

export type DueTask = {
  userId: string;
  title: string;
  deadline: Date;
  status: TaskStatus;
  groupName: string | null;
};

/** Tasks whose deadline falls in [from, to), scoped to those users. */
export async function getTasksDueBetween(
  from: Date,
  to: Date,
  userIds?: string[],
): Promise<DueTask[]> {
  const conditions = [
    isNotNull(tasks.deadline),
    gte(tasks.deadline, from),
    lt(tasks.deadline, to),
  ];
  if (userIds && userIds.length > 0) {
    conditions.push(inArray(tasks.userId, userIds));
  }

  const rows = await db
    .select({
      userId: tasks.userId,
      title: tasks.title,
      deadline: tasks.deadline,
      status: tasks.status,
      groupName: taskGroups.name,
    })
    .from(tasks)
    .leftJoin(taskGroups, eq(tasks.groupId, taskGroups.id))
    .where(and(...conditions))
    .orderBy(asc(tasks.deadline));

  return rows.map((row) => ({
    ...row,
    deadline: row.deadline!,
    status: row.status as TaskStatus,
  }));
}
