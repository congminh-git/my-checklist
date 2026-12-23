"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Folder, X } from "lucide-react";
import type { TaskStatus } from "@/lib/db/schema";
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from "@/lib/utils/tasks";
import { formatVietnamTime, relativeDayLabel } from "@/lib/utils/vietnam-time";

export type TaskListItem = {
  id: string;
  title: string;
  status: TaskStatus;
  /** Date the item is grouped and labelled by (deadline or completion time). */
  at: Date;
  groupName: string | null;
};

/**
 * Menu item that opens a read-only list of tasks in a modal.
 * Used by "Việc sắp tới" and "Mới hoàn thành".
 */
export function TaskListDialog({
  triggerLabel,
  title,
  subtitle,
  emptyLabel,
  tasks,
  icon,
  badgeCount,
  tone = "indigo",
}: {
  triggerLabel: string;
  title: string;
  subtitle: string;
  emptyLabel: string;
  tasks: TaskListItem[];
  icon: ReactNode;
  badgeCount?: number;
  tone?: "indigo" | "emerald";
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, TaskListItem[]>();
    for (const task of tasks) {
      const key = relativeDayLabel(task.at);
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return [...map.entries()];
  }, [tasks]);

  const badgeClass =
    tone === "emerald"
      ? "bg-emerald-600"
      : "bg-indigo-600";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
      >
        {icon}
        <span>{triggerLabel}</span>
        {badgeCount ? (
          <span
            className={`ml-auto flex size-5 items-center justify-center rounded-full text-[11px] font-semibold text-white ${badgeClass}`}
          >
            {badgeCount}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogRef}
        aria-label={title}
        className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-indigo-100 bg-white p-0 shadow-xl backdrop:bg-indigo-950/40 open:flex open:max-h-[85dvh] open:flex-col"
      >
        {open ? (
          <>
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-indigo-950">{title}</h2>
                <p className="text-xs text-slate-500">
                  {subtitle} · {tasks.length} công việc
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="flex size-8 items-center justify-center rounded-lg text-indigo-500 hover:bg-indigo-50"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {tasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">{emptyLabel}</p>
              ) : (
                <div className="flex flex-col gap-5">
                  {groups.map(([label, groupTasks]) => (
                    <section key={label}>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                        {label}
                      </h3>
                      <ul className="flex flex-col gap-2">
                        {groupTasks.map((task) => {
                          const status = task.status as TaskStatus;
                          return (
                            <li
                              key={task.id}
                              className="rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="min-w-0 flex-1 break-words text-sm font-medium text-indigo-950">
                                  {task.title}
                                </p>
                                <span
                                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[status]}`}
                                >
                                  {STATUS_LABELS[status]}
                                </span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                <span className="flex items-center gap-1">
                                  {formatVietnamTime(task.at)}
                                </span>
                                {task.groupName ? (
                                  <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                                    <Folder className="size-3" aria-hidden />
                                    {task.groupName}
                                  </span>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
