import { getSession } from "@/lib/auth";
import {
  getShareSettings,
  rotateShareToken,
  saveShareGroups,
} from "@/lib/db/share";

export const instant = false;

function buildUrl(request: Request, token: string): string {
  const origin = new URL(request.url).origin;
  return `${origin}/share/${encodeURIComponent(token)}`;
}

/** Current share settings, so the picker can preselect what is already shared. */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const settings = await getShareSettings(session.id);
    return Response.json({
      url: settings ? buildUrl(request, settings.token) : null,
      groupIds: settings?.sharedGroupIds ?? [],
    });
  } catch (error) {
    console.error("Get share settings failed:", error);
    return Response.json({ error: "Không thể đọc cấu hình chia sẻ." }, { status: 500 });
  }
}

/** Save the selected groups (creating the link if needed) or rotate it. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    if (body?.rotate === true) {
      const token = await rotateShareToken(session.id);
      return Response.json({ url: buildUrl(request, token) });
    }

    const groupIds = Array.isArray(body?.groupIds)
      ? body.groupIds.filter((id: unknown): id is string => typeof id === "string")
      : [];
    if (groupIds.length === 0) {
      return Response.json(
        { error: "Chọn ít nhất một nhóm công việc để chia sẻ." },
        { status: 400 },
      );
    }

    const token = await saveShareGroups(session.id, groupIds);
    return Response.json({ url: buildUrl(request, token), groupIds });
  } catch (error) {
    console.error("Create share link failed:", error);
    return Response.json({ error: "Không thể tạo liên kết." }, { status: 500 });
  }
}
