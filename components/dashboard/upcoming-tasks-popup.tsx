"use client";

import { CalendarClock } from "lucide-react";
import type { UpcomingTask } from "@/lib/db/upcoming";
import { TaskListDialog } from "@/components/dashboard/task-list-dialog";
import { startOfVietnamDay } from "@/lib/utils/vietnam-time";

/** Menu item listing tasks due today and in the next few days. */
export function UpcomingTasksPopup({ tasks }: { tasks: UpcomingTask[] }) {
  const today = startOfVietnamDay(new Date()).getTime();
  const todayCount = tasks.filter(
    (task) => startOfVietnamDay(task.deadline).getTime() === today,
  ).length;

  return (
    <TaskListDialog
      triggerLabel="Việc sắp tới"
      title="Việc cần hoàn thành"
      subtitle="Hôm nay và 3 ngày tới"
      emptyLabel="Không có công việc nào hạn chót trong 3 ngày tới."
      tasks={tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        at: task.deadline,
        groupName: task.groupName,
      }))}
      icon={<CalendarClock className="size-4" aria-hidden />}
      badgeCount={todayCount}
    />
  );
}
