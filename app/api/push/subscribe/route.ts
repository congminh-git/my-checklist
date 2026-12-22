import { and, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { pushSubscriptions } from "@/lib/db/schema";
import {
  disablePushSubscription,
  savePushSubscription,
} from "@/lib/db/push";
import { getVapidKeys } from "@/lib/push/vapid";

export const instant = false;

type SubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

function parseSubscription(body: unknown): SubscriptionInput | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Partial<SubscriptionInput>;
  if (
    typeof value.endpoint !== "string" ||
    !value.keys ||
    typeof value.keys.p256dh !== "string" ||
    typeof value.keys.auth !== "string"
  ) {
    return null;
  }
  return {
    endpoint: value.endpoint,
    keys: { p256dh: value.keys.p256dh, auth: value.keys.auth },
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select({ endpoint: pushSubscriptions.endpoint })
    .from(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.userId, session.id),
        eq(pushSubscriptions.enabled, true),
      ),
    );
  return Response.json({ subscribed: rows.length > 0 });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!getVapidKeys()) {
    return Response.json(
      { error: "Web Push chưa được cấu hình trên server." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  const subscription = parseSubscription(body);
  if (!subscription) {
    return Response.json({ error: "Invalid subscription" }, { status: 400 });
  }

  try {
    await savePushSubscription(session.id, {
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Save push subscription failed:", error);
    return Response.json({ error: "Không thể lưu đăng ký thông báo." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const subscription = parseSubscription(body);
  if (!subscription) {
    return Response.json({ error: "Invalid subscription" }, { status: 400 });
  }

  try {
    await disablePushSubscription(session.id, subscription.endpoint);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Disable push subscription failed:", error);
    return Response.json({ error: "Không thể tắt thông báo." }, { status: 500 });
  }
}
