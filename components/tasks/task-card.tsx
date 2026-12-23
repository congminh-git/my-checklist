"use client";

import type { Task } from "@/lib/db/schema";
import { AlertTriangle, CalendarClock, CheckCircle2, Circle, Clock, Folder, Loader, StickyNote, XCircle } from "lucide-react";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDate,
  isOverdue,
} from "@/lib/utils/tasks";
import type { TaskStatus } from "@/lib/db/schema";

const STATUS_ICONS: Record<TaskStatus, typeof Circle> = {
  TODO: Circle,
  IN_PROGRESS: Loader,
  COMPLETED: CheckCircle2,
  CANCELLED: XCircle,
};

/** Left border tint so the card status reads at a glance. */
const STATUS_CARD_ACCENT: Record<TaskStatus, string> = {
  TODO: "border-l-4 border-l-amber-400",
  IN_PROGRESS: "border-l-4 border-l-sky-400",
  COMPLETED: "border-l-4 border-l-emerald-400",
  CANCELLED: "border-l-4 border-l-rose-400",
};

export function TaskCard({
  task,
  groupName,
  onOpen,
}: {
  task: Task;
  groupName?: string;
  onOpen: (task: Task) => void;
}) {
  const status = task.status as TaskStatus;
  const overdue = isOverdue(task.deadline, status);
  const StatusIcon = STATUS_ICONS[status];

  return (
    <button
      type="button"
      onClick={() => onOpen(task)}
      className={`w-full rounded-2xl border border-indigo-100 bg-white p-4 text-left shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
        overdue ? "border-l-4 border-l-red-500 bg-red-50/40" : STATUS_CARD_ACCENT[status]
      }`}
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
          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm ${STATUS_BADGE_CLASSES[status]}`}
        >
          <StatusIcon
            className={`size-3.5 ${status === "IN_PROGRESS" ? "animate-spin" : ""}`}
            aria-hidden
          />
          {STATUS_LABELS[status]}
        </span>
      </div>

      {task.notes ? (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
          <StickyNote className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span className="line-clamp-2 break-words">{task.notes}</span>
        </p>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {groupName ? (
          <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
            <Folder className="size-3" aria-hidden />
            {groupName}
          </span>
        ) : null}
        <span className="flex items-center gap-1">
          <Clock className="size-3" aria-hidden />
          {formatDate(task.createdAt)}
        </span>
        {task.deadline ? (
          <span
            className={`flex items-center gap-1 ${
              overdue
                ? "rounded-full border border-red-300 bg-red-100 px-2 py-0.5 font-semibold text-red-800"
                : ""
            }`}
          >
            {overdue ? (
              <AlertTriangle className="size-3" aria-hidden />
            ) : (
              <CalendarClock className="size-3" aria-hidden />
            )}
            {overdue ? "Quá hạn " : "Hạn "}
            {formatDate(task.deadline)}
          </span>
        ) : null}
        {task.completedAt ? (
          <span className="flex items-center gap-1 text-emerald-700">
            <CheckCircle2 className="size-3" aria-hidden />
            {formatDate(task.completedAt)}
          </span>
        ) : null}
      </div>
    </button>
  );
}
