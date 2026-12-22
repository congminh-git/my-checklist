"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, Folder, X } from "lucide-react";
import type { UpcomingTask } from "@/lib/db/upcoming";
import type { TaskStatus } from "@/lib/db/schema";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
} from "@/lib/utils/tasks";
import {
  formatVietnamTime,
  relativeDayLabel,
  startOfVietnamDay,
} from "@/lib/utils/vietnam-time";

export function UpcomingTasksPopup({
  tasks,
  variant = "button",
}: {
  tasks: UpcomingTask[];
  variant?: "button" | "menu";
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
    const map = new Map<string, UpcomingTask[]>();
    for (const task of tasks) {
      const key = relativeDayLabel(task.deadline);
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return [...map.entries()];
  }, [tasks]);

  const todayCount = tasks.filter(
    (task) =>
      startOfVietnamDay(task.deadline).getTime() ===
      startOfVietnamDay(new Date()).getTime(),
  ).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === "menu"
            ? "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
            : "flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
        }
      >
        <CalendarClock className="size-4" aria-hidden />
        <span>
          {variant === "menu" ? "Việc sắp tới" : null}
          {variant === "button" ? <span className="sm:hidden">Sắp tới</span> : null}
          {variant === "button" ? <span className="hidden sm:inline">Việc sắp tới</span> : null}
        </span>
        {todayCount > 0 ? (
          <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
            {todayCount}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Công việc sắp tới"
        className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-indigo-100 bg-white p-0 shadow-xl backdrop:bg-indigo-950/40 open:flex open:max-h-[85dvh] open:flex-col"
      >
        {open ? (
          <>
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-indigo-950">
              Việc cần hoàn thành
            </h2>
            <p className="text-xs text-slate-500">
              Hôm nay và 3 ngày tới · {tasks.length} công việc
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
            <p className="py-8 text-center text-sm text-slate-500">
              Không có công việc nào hạn chót trong 3 ngày tới.
            </p>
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
                              <CalendarClock className="size-3" aria-hidden />
                              {formatVietnamTime(task.deadline)}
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
