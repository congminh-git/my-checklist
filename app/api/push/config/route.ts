import { getVapidKeys } from "@/lib/push/vapid";

export const instant = false;

export async function GET(request: Request) {
  // Reading the request opts this route out of static prerendering, so the
  // VAPID public key always reflects the current environment.
  void request.headers.get("accept");
  const keys = getVapidKeys();
  if (!keys) {
    return Response.json({ enabled: false, publicKey: null });
  }
  return Response.json({ enabled: true, publicKey: keys.publicKey });
}
