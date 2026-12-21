"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  taskGroups,
  tasks,
  TASK_STATUSES,
  type TaskStatus,
} from "@/lib/db/schema";
import { requireSession } from "@/lib/auth";

export type TaskActionState = { error: string | null; success?: boolean };

function parseStatus(raw: FormDataEntryValue | null): TaskStatus | null {
  const value = String(raw ?? "TODO");
  return (TASK_STATUSES as readonly string[]).includes(value)
    ? (value as TaskStatus)
    : null;
}

function parseDeadline(raw: FormDataEntryValue | null): Date | null | "invalid" {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "invalid" : date;
}

function parseTitle(raw: FormDataEntryValue | null): string | null {
  const title = String(raw ?? "").trim();
  if (!title || title.length > 255) return null;
  return title;
}

/** Returns null for "unassigned", a verified group id, or "invalid". */
async function parseGroupId(
  raw: FormDataEntryValue | null,
  userId: string,
): Promise<string | null | "invalid"> {
  const value = String(raw ?? "").trim();
  if (!value) return null;

  const [group] = await db
    .select({ id: taskGroups.id })
    .from(taskGroups)
    .where(and(eq(taskGroups.id, value), eq(taskGroups.userId, userId)))
    .limit(1);

  return group ? group.id : "invalid";
}

export async function createTask(
  _prev: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const session = await requireSession();

  const title = parseTitle(formData.get("title"));
  if (!title) return { error: "Vui lòng nhập tiêu đề (tối đa 255 ký tự)." };

  const status = parseStatus(formData.get("status"));
  if (!status) return { error: "Trạng thái không hợp lệ." };

  const deadline = parseDeadline(formData.get("deadline"));
  if (deadline === "invalid") return { error: "Hạn chót không hợp lệ." };

  const notes = String(formData.get("notes") ?? "").trim() || null;

  try {
    const groupId = await parseGroupId(formData.get("group_id"), session.id);
    if (groupId === "invalid") return { error: "Nhóm công việc không hợp lệ." };

    await db.insert(tasks).values({
      userId: session.id,
      title,
      status,
      deadline,
      notes,
      groupId,
      completedAt: status === "COMPLETED" ? new Date() : null,
    });
  } catch (error) {
    console.error("createTask failed:", error);
    return { error: "Không tạo được công việc. Vui lòng thử lại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}

export async function updateTask(
  _prev: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const session = await requireSession();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Thiếu mã công việc." };

  const title = parseTitle(formData.get("title"));
  if (!title) return { error: "Vui lòng nhập tiêu đề (tối đa 255 ký tự)." };

  const status = parseStatus(formData.get("status"));
  if (!status) return { error: "Trạng thái không hợp lệ." };

  const deadline = parseDeadline(formData.get("deadline"));
  if (deadline === "invalid") return { error: "Hạn chót không hợp lệ." };

  const notes = String(formData.get("notes") ?? "").trim() || null;

  try {
    const groupId = await parseGroupId(formData.get("group_id"), session.id);
    if (groupId === "invalid") return { error: "Nhóm công việc không hợp lệ." };

    const [existing] = await db
      .select({ status: tasks.status, completedAt: tasks.completedAt })
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, session.id)))
      .limit(1);

    if (!existing) return { error: "Không tìm thấy công việc." };

    let completedAt = existing.completedAt;
    if (status === "COMPLETED" && existing.status !== "COMPLETED") {
      completedAt = new Date();
    } else if (status !== "COMPLETED") {
      completedAt = null;
    }

    await db
      .update(tasks)
      .set({ title, status, deadline, notes, completedAt, groupId })
      .where(and(eq(tasks.id, id), eq(tasks.userId, session.id)));
  } catch (error) {
    console.error("updateTask failed:", error);
    return { error: "Không cập nhật được công việc. Vui lòng thử lại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}

export async function deleteTask(id: string): Promise<TaskActionState> {
  const session = await requireSession();
  if (!id) return { error: "Thiếu mã công việc." };

  try {
    await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, session.id)));
  } catch (error) {
    console.error("deleteTask failed:", error);
    return { error: "Không xoá được công việc. Vui lòng thử lại." };
  }

  revalidatePath("/dashboard");
  return { error: null, success: true };
}
