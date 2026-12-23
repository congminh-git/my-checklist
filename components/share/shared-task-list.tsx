import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Folder,
  StickyNote,
} from "lucide-react";
import type { Task } from "@/lib/db/schema";
import type { TaskStatus } from "@/lib/db/schema";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDate,
  isOverdue,
} from "@/lib/utils/tasks";

export function SharedTaskList({
  tasks,
  groups,
}: {
  tasks: Task[];
  groups: { id: string; name: string }[];
}) {
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));

  return (
    <section aria-label="Công việc được chia sẻ" className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-indigo-700">
        {tasks.length} công việc
      </h2>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-4 py-12 text-center">
          <ClipboardList className="size-8 text-indigo-400" aria-hidden />
          <p className="text-sm font-medium text-slate-600">
            Chưa có công việc nào
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {tasks.map((task) => {
            const status = task.status as TaskStatus;
            const overdue = isOverdue(task.deadline, status);
            return (
              <li
                key={task.id}
                className={`rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm ${
                  overdue ? "border-l-4 border-l-red-500 bg-red-50/40" : ""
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
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[status]}`}
                  >
                    {STATUS_LABELS[status]}
                  </span>
                </div>

                {task.notes ? (
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
                    <StickyNote className="mt-0.5 size-3 shrink-0" aria-hidden />
                    <span className="break-words">{task.notes}</span>
                  </p>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  {task.groupId && groupNames.get(task.groupId) ? (
                    <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                      <Folder className="size-3" aria-hidden />
                      {groupNames.get(task.groupId)}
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
