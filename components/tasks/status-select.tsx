"use client";

import { TASK_STATUSES, type TaskStatus } from "@/lib/db/schema";
import { STATUS_LABELS } from "@/lib/utils/tasks";

export function StatusSelect({
  id,
  defaultValue,
}: {
  id?: string;
  defaultValue: TaskStatus;
}) {
  return (
    <select
      id={id}
      name="status"
      defaultValue={defaultValue}
      className="h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
    >
      {TASK_STATUSES.map((status) => (
        <option key={status} value={status}>
          {STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  );
}
