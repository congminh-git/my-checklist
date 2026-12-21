"use client";

import { useEffect, useRef } from "react";
import {
  CalendarClock,
  Folder,
  StickyNote,
  X,
} from "lucide-react";
import type { CalendarTask } from "@/lib/db/analytics";
import type { TaskStatus } from "@/lib/db/schema";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDate,
  isOverdue,
} from "@/lib/utils/tasks";

function timeLabel(value: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function CalendarDayDrawer({
  dateKey,
  dateLabel,
  tasks,
  onClose,
}: {
  dateKey: string | null;
  dateLabel: string;
  tasks: CalendarTask[];
  onClose: () => void;
}) {
  const open = dateKey !== null;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
    >
      <button
        type="button"
        aria-label="Đóng chi tiết ngày"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={`absolute inset-0 bg-indigo-950/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <section
        role="dialog"
        aria-modal={open}
        aria-label={`Công việc hạn ${dateLabel}`}
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-indigo-950">
              Hạn chót {dateLabel}
            </h2>
            <p className="text-xs text-slate-500">
              {tasks.length} công việc
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            tabIndex={open ? 0 : -1}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-indigo-500 hover:bg-indigo-50"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {tasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-4 text-center text-sm text-slate-500">
              Không có công việc nào hạn chót ngày này.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {tasks.map((task) => {
                const status = task.status as TaskStatus;
                const overdue = isOverdue(task.deadline, status);
                return (
                  <li
                    key={task.id}
                    className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3
                        className={`min-w-0 flex-1 break-words text-sm font-medium ${
                          status === "COMPLETED" || status === "CANCELLED"
                            ? "text-slate-500 line-through"
                            : "text-indigo-950"
                        }`}
                      >
                        {task.title}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[status]}`}
                      >
                        {STATUS_LABELS[status]}
                      </span>
                    </div>
                    {task.notes ? (
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                        <StickyNote
                          className="mt-0.5 size-3 shrink-0"
                          aria-hidden
                        />
                        <span className="whitespace-pre-wrap break-words">
                          {task.notes}
                        </span>
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <CalendarClock className="size-3" aria-hidden />
                        <span className={overdue ? "font-medium text-amber-700" : ""}>
                          {overdue ? "Quá hạn " : ""}
                          {timeLabel(task.deadline)}
                        </span>
                      </span>
                      {task.groupName ? (
                        <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                          <Folder className="size-3" aria-hidden />
                          {task.groupName}
                        </span>
                      ) : null}
                      {task.deadline ? (
                        <span className="text-slate-400">
                          {formatDate(task.deadline)}
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
