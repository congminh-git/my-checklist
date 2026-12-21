"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { taskGroups } from "@/lib/db/schema";
import { requireSession } from "@/lib/auth";

export type GroupActionState = { error: string | null; success?: boolean };

function parseName(raw: FormDataEntryValue | null): string | null {
  const name = String(raw ?? "").trim();
  if (!name || name.length > 100) return null;
  return name;
}

function parseDescription(raw: FormDataEntryValue | null): string | null {
  return String(raw ?? "").trim() || null;
}

export async function createGroup(
  _prev: GroupActionState,
  formData: FormData,
): Promise<GroupActionState> {
  const session = await requireSession();
  const name = parseName(formData.get("name"));
  if (!name) return { error: "Vui lòng nhập tên nhóm (tối đa 100 ký tự)." };

  try {
    await db.insert(taskGroups).values({
      userId: session.id,
      name,
      description: parseDescription(formData.get("description")),
    });
  } catch (error) {
    console.error("createGroup failed:", error);
    return { error: "Không tạo được nhóm. Tên nhóm có thể đã tồn tại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}

export async function updateGroup(
  _prev: GroupActionState,
  formData: FormData,
): Promise<GroupActionState> {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Thiếu mã nhóm." };

  const name = parseName(formData.get("name"));
  if (!name) return { error: "Vui lòng nhập tên nhóm (tối đa 100 ký tự)." };

  try {
    await db
      .update(taskGroups)
      .set({ name, description: parseDescription(formData.get("description")) })
      .where(and(eq(taskGroups.id, id), eq(taskGroups.userId, session.id)));
  } catch (error) {
    console.error("updateGroup failed:", error);
    return { error: "Không cập nhật được nhóm. Tên nhóm có thể đã tồn tại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}

export async function deleteGroup(id: string): Promise<GroupActionState> {
  const session = await requireSession();
  if (!id) return { error: "Thiếu mã nhóm." };

  try {
    await db
      .delete(taskGroups)
      .where(and(eq(taskGroups.id, id), eq(taskGroups.userId, session.id)));
  } catch (error) {
    console.error("deleteGroup failed:", error);
    return { error: "Không xoá được nhóm. Vui lòng thử lại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}
