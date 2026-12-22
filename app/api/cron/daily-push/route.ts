import webpush from "web-push";
import {
  getEnabledPushSubscriptions,
  getTasksDueBetween,
  type PushSubscriptionRow,
} from "@/lib/db/push";
import { getVapidKeys } from "@/lib/push/vapid";
import {
  formatVietnamTime,
  todayRangeVietnam,
} from "@/lib/utils/vietnam-time";
import { STATUS_LABELS } from "@/lib/utils/tasks";
import type { DueTask } from "@/lib/db/push";

export const instant = false;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

function buildMessage(tasks: DueTask[], username: string) {
  const active = tasks.filter(
    (task) => task.status !== "COMPLETED" && task.status !== "CANCELLED",
  );
  const shown = (active.length ? active : tasks).slice(0, 5);
  const lines = shown.map((task) => {
    const group = task.groupName ? ` [${task.groupName}]` : "";
    return `• ${formatVietnamTime(task.deadline)} ${task.title}${group} — ${STATUS_LABELS[task.status]}`;
  });
  const more = tasks.length > shown.length ? `\n… và ${tasks.length - shown.length} việc khác` : "";

  return {
    title: `My Tasks — ${tasks.length} việc hạn hôm nay`,
    body: `Chào ${username},\n${lines.join("\n")}${more}\n\nMở lịch để xem chi tiết.`,
  };
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vapid = getVapidKeys();
  if (!vapid) {
    return Response.json(
      { error: "Web Push chưa được cấu hình." },
      { status: 503 },
    );
  }
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  try {
    const subscriptions = await getEnabledPushSubscriptions();
    if (subscriptions.length === 0) {
      return Response.json({ sent: 0, message: "Không có thiết bị nào đăng ký." });
    }

    const { from, to } = todayRangeVietnam();
    const dueTasks = await getTasksDueBetween(
      from,
      to,
      [...new Set(subscriptions.map((s) => s.userId))],
    );

    const tasksByUser = new Map<string, DueTask[]>();
    for (const task of dueTasks) {
      tasksByUser.set(task.userId, [...(tasksByUser.get(task.userId) ?? []), task]);
    }

    let sent = 0;
    let skipped = 0;
    const deadEndpoints: (PushSubscriptionRow & { userId: string })[] = [];

    await Promise.all(
      subscriptions.map(async (subscription) => {
        const userTasks = tasksByUser.get(subscription.userId) ?? [];
        // Không gửi thông báo rỗng lúc 9h sáng.
        if (userTasks.length === 0) {
          skipped += 1;
          return;
        }
        const message = buildMessage(userTasks, subscription.username);
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            JSON.stringify({
              ...message,
              tag: `my-tasks-daily-${new Date().toISOString().slice(0, 10)}`,
              url: "/dashboard/calendar",
            }),
          );
          sent += 1;
        } catch (error) {
          const status =
            error && typeof error === "object" && "statusCode" in error
              ? Number((error as { statusCode: unknown }).statusCode)
              : 0;
          if (status === 404 || status === 410) {
            deadEndpoints.push(subscription);
          }
          console.error("Push send failed:", status, error);
        }
      }),
    );

    // Disable dead endpoints so subsequent cron runs stay clean.
    if (deadEndpoints.length > 0) {
      const { disablePushSubscription } = await import("@/lib/db/push");
      await Promise.all(
        deadEndpoints.map((s) =>
          disablePushSubscription(s.userId, s.endpoint).catch((error) =>
            console.error("Disable dead subscription failed:", error),
          ),
        ),
      );
    }

    return Response.json({ sent, skipped, deadEndpoints: deadEndpoints.length });
  } catch (error) {
    console.error("Daily push cron failed:", error);
    return Response.json({ error: "Lỗi khi gửi thông báo." }, { status: 500 });
  }
}
