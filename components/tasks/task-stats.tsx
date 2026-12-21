import type { TaskStats } from "@/lib/db/queries";
import { AlertTriangle, CheckCircle2, CircleDashed, ListTodo, Timer } from "lucide-react";

export function TaskStatsCards({ stats }: { stats: TaskStats }) {
  const items = [
    { label: "Tổng cộng", value: stats.total, icon: ListTodo, card: "border-indigo-200 bg-indigo-50/70", tone: "text-indigo-700" },
    { label: "Cần làm", value: stats.TODO, icon: CircleDashed, card: "border-slate-200 bg-white", tone: "text-slate-600" },
    { label: "Đang làm", value: stats.IN_PROGRESS, icon: Timer, card: "border-sky-200 bg-sky-50/70", tone: "text-sky-700" },
    { label: "Hoàn thành", value: stats.COMPLETED, icon: CheckCircle2, card: "border-emerald-200 bg-emerald-50/70", tone: "text-emerald-700" },
  ];

  return (
    <section aria-label="Tóm tắt" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(({ label, value, icon: Icon, card, tone }) => (
        <div
          key={label}
          className={`rounded-2xl border p-4 shadow-sm ${card}`}
        >
          <div className={`flex items-center gap-1.5 text-xs font-medium ${tone}`}>
            <Icon className="size-3.5" aria-hidden />
            {label}
          </div>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
      ))}
      {stats.overdue > 0 ? (
        <div className="col-span-2 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:col-span-4">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          {stats.overdue} công việc đã quá hạn.
        </div>
      ) : null}
    </section>
  );
}
