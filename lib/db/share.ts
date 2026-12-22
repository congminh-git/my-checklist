import "server-only";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { shareLinks, users } from "@/lib/db/schema";

function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Return the existing share settings or null when nothing was shared yet. */
export async function getShareSettings(userId: string): Promise<{
  token: string;
  sharedGroupIds: string[] | null;
} | null> {
  const [existing] = await db
    .select({
      token: shareLinks.token,
      sharedGroupIds: shareLinks.sharedGroupIds,
    })
    .from(shareLinks)
    .where(eq(shareLinks.userId, userId))
    .limit(1);
  return existing ?? null;
}

/** Create or reuse the link and replace which groups it exposes. */
export async function saveShareGroups(
  userId: string,
  groupIds: string[],
): Promise<string> {
  const [updated] = await db
    .update(shareLinks)
    .set({ sharedGroupIds: groupIds })
    .where(eq(shareLinks.userId, userId))
    .returning({ token: shareLinks.token });
  if (updated) return updated.token;

  const token = newToken();
  await db
    .insert(shareLinks)
    .values({ userId, token, sharedGroupIds: groupIds })
    .onConflictDoNothing({ target: shareLinks.userId });

  const [stored] = await db
    .select({ token: shareLinks.token })
    .from(shareLinks)
    .where(eq(shareLinks.userId, userId))
    .limit(1);
  return stored?.token ?? token;
}

/** Rotate (revoke the old link and create a new one), keeping the shared groups. */
export async function rotateShareToken(userId: string): Promise<string> {
  const token = newToken();
  const [updated] = await db
    .update(shareLinks)
    .set({ token, createdAt: new Date() })
    .where(eq(shareLinks.userId, userId))
    .returning({ token: shareLinks.token });
  if (updated) return updated.token;

  await db
    .insert(shareLinks)
    .values({ userId, token })
    .onConflictDoNothing({ target: shareLinks.userId });
  const [stored] = await db
    .select({ token: shareLinks.token })
    .from(shareLinks)
    .where(eq(shareLinks.userId, userId))
    .limit(1);
  return stored?.token ?? token;
}

/** Resolve a public token to the owner's safe display info and shared scope. */
export async function resolveShareToken(token: string): Promise<{
  userId: string;
  username: string;
  sharedGroupIds: string[] | null;
} | null> {
  const [row] = await db
    .select({
      userId: users.id,
      username: users.username,
      sharedGroupIds: shareLinks.sharedGroupIds,
    })
    .from(shareLinks)
    .innerJoin(users, eq(users.id, shareLinks.userId))
    .where(sql`${shareLinks.token} = ${token}`)
    .limit(1);
  return row ?? null;
}
