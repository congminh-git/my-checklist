"use client";

import { useActionState, useEffect } from "react";
import type { Task, TaskStatus } from "@/lib/db/schema";
import type { TaskActionState } from "@/app/actions/tasks";
import { Loader2 } from "lucide-react";
import { StatusSelect } from "@/components/tasks/status-select";

const inputClass =
  "h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function toLocalInputValue(value: Date | null): string {
  if (!value) return "";
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function TaskForm({
  action,
  task,
  groups,
  submitLabel,
  onSuccess,
}: {
  action: (
    prev: TaskActionState,
    formData: FormData,
  ) => Promise<TaskActionState>;
  task?: Task;
  groups: { id: string; name: string }[];
  submitLabel: string;
  onSuccess: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {
    error: null,
  } as TaskActionState);

  useEffect(() => {
    if (state.success) onSuccess();
  }, [state, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {task ? <input type="hidden" name="id" value={task.id} /> : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-title" className="text-sm font-medium">
          Tiêu đề <span className="text-red-500">*</span>
        </label>
        <input
          id="task-title"
          name="title"
          required
          maxLength={255}
          defaultValue={task?.title ?? ""}
          placeholder="Bạn cần làm gì?"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-status" className="text-sm font-medium">
          Trạng thái
        </label>
        <StatusSelect
          id="task-status"
          defaultValue={(task?.status as TaskStatus | undefined) ?? "TODO"}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-group" className="text-sm font-medium">
          Nhóm công việc
        </label>
        <select
          id="task-group"
          name="group_id"
          defaultValue={task?.groupId ?? ""}
          className={inputClass}
        >
          <option value="">Chưa phân nhóm</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-deadline" className="text-sm font-medium">
          Hạn chót <span className="text-slate-400">(không bắt buộc)</span>
        </label>
        <input
          id="task-deadline"
          name="deadline"
          type="datetime-local"
          defaultValue={toLocalInputValue(task?.deadline ?? null)}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-notes" className="text-sm font-medium">
          Ghi chú <span className="text-slate-400">(không bắt buộc)</span>
        </label>
        <textarea
          id="task-notes"
          name="notes"
          rows={3}
          defaultValue={task?.notes ?? ""}
          placeholder="Thông tin chi tiết…"
          className="w-full resize-y rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {task ? (
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-indigo-50 p-3 text-xs">
          <div>
            <dt className="text-slate-500">Ngày tạo</dt>
            <dd className="mt-0.5 font-medium text-slate-700">
              {new Date(task.createdAt).toLocaleString("vi-VN")}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Hoàn thành lúc</dt>
            <dd className="mt-0.5 font-medium text-slate-700">
              {task.completedAt
                ? new Date(task.completedAt).toLocaleString("vi-VN")
                : "—"}
            </dd>
          </div>
        </dl>
      ) : null}

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onSuccess}
          className="h-10 rounded-xl border border-indigo-200 px-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
        >
          Huỷ
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
