"use client";

import { CheckCircle2 } from "lucide-react";
import type { CompletedTask } from "@/lib/db/completed";
import { TaskListDialog } from "@/components/dashboard/task-list-dialog";
import { startOfVietnamDay } from "@/lib/utils/vietnam-time";

/** Menu item listing tasks completed in the last 7 days (including today). */
export function CompletedTasksPopup({ tasks }: { tasks: CompletedTask[] }) {
  const today = startOfVietnamDay(new Date()).getTime();
  const todayCount = tasks.filter(
    (task) => startOfVietnamDay(task.completedAt).getTime() === today,
  ).length;

  return (
    <TaskListDialog
      triggerLabel="Mới hoàn thành"
      title="Công việc mới hoàn thành"
      subtitle="7 ngày gần nhất"
      emptyLabel="Chưa có công việc nào hoàn thành trong 7 ngày gần đây."
      tasks={tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        at: task.completedAt,
        groupName: task.groupName,
      }))}
      icon={<CheckCircle2 className="size-4" aria-hidden />}
      badgeCount={todayCount}
      tone="emerald"
    />
  );
}
