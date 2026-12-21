"use client";

import { useState } from "react";
import type { CalendarTask } from "@/lib/db/analytics";
import { CalendarDayDrawer } from "@/components/dashboard/calendar-day-drawer";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const STATUS_DOT: Record<string, string> = {
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-sky-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-rose-400",
};

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dayLabel(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function CalendarGrid({
  month,
  tasks,
}: {
  month: Date;
  tasks: CalendarTask[];
}) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const byDay = new Map<string, CalendarTask[]>();
  for (const task of tasks) {
    const key = dayKey(new Date(task.deadline));
    byDay.set(key, [...(byDay.get(key) ?? []), task]);
  }

  const from = new Date(month.getFullYear(), month.getMonth(), 1);
  const firstWeekday = (from.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(
    from.getFullYear(),
    from.getMonth() + 1,
    0,
  ).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const todayKey = dayKey(new Date());
  const selectedDate = selectedDay
    ? new Date(
        Number(selectedDay.slice(0, 4)),
        Number(selectedDay.slice(5, 7)) - 1,
        Number(selectedDay.slice(8, 10)),
      )
    : null;
  const selectedTasks = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  return (
    <>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          if (day === null) return <div key={`blank-${index}`} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const key = dayKey(date);
          const dayTasks = byDay.get(key) ?? [];
          const isToday = key === todayKey ? "ring-2 ring-indigo-400" : "";
          const isSelected = key === selectedDay ? "border-indigo-500 bg-indigo-50" : "";
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedDay(key)}
              aria-label={`${dayLabel(date)}, ${dayTasks.length} công việc`}
              className={`flex min-h-16 flex-col rounded-xl border border-indigo-100 bg-white p-1.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:min-h-20 ${isToday} ${isSelected}`}
            >
              <span className="text-xs font-medium text-slate-600">{day}</span>
              <span className="mt-1 flex flex-col gap-1">
                {dayTasks.slice(0, 3).map((task) => (
                  <span
                    key={task.id}
                    title={`${task.title} — ${new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date(task.deadline))}`}
                    className="flex items-center gap-1 text-[10px] text-slate-600"
                  >
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[task.status]}`}
                    />
                    <span className="truncate">{task.title}</span>
                  </span>
                ))}
                {dayTasks.length > 3 ? (
                  <span className="text-[10px] text-indigo-600">
                    +{dayTasks.length - 3} việc
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <CalendarDayDrawer
        dateKey={selectedDay}
        dateLabel={selectedDate ? dayLabel(selectedDate) : ""}
        tasks={selectedTasks}
        onClose={() => setSelectedDay(null)}
      />
    </>
  );
}
