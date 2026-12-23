"use client";

import { CheckSquare } from "lucide-react";
import { DashboardMenu } from "@/components/dashboard/dashboard-menu";
import type { UpcomingTask } from "@/lib/db/upcoming";
import type { CompletedTask } from "@/lib/db/completed";

export function DashboardHeader({
  username,
  filter = "ALL",
  group = "ALL",
  upcomingTasks = [],
  completedTasks = [],
  shareGroups = [],
}: {
  username: string;
  filter?: string;
  group?: string;
  upcomingTasks?: UpcomingTask[];
  completedTasks?: CompletedTask[];
  shareGroups?: { id: string; name: string; taskCount: number }[];
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <CheckSquare className="size-5" aria-hidden />
        </span>
        <h1 className="truncate text-xl font-semibold tracking-tight text-indigo-950 sm:text-2xl">
          My Tasks
        </h1>
      </div>

      <DashboardMenu
        username={username}
        filter={filter}
        group={group}
        upcomingTasks={upcomingTasks}
        completedTasks={completedTasks}
        shareGroups={shareGroups}
      />
    </header>
  );
}
