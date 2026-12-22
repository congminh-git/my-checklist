import "server-only";

/**
 * VAPID keys for Web Push. Generate once with:
 *   npx web-push generate-vapid-keys
 * then set VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT in Vercel env.
 */
export function getVapidKeys(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT || "mailto:admin@localhost";

  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}
