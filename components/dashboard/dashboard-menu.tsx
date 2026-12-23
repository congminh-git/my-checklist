"use client";

import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { FileSpreadsheet, LogOut, Menu, User, X } from "lucide-react";
import { PushToggle } from "@/components/dashboard/push-toggle";
import { UpcomingTasksPopup } from "@/components/dashboard/upcoming-tasks-popup";
import { CompletedTasksPopup } from "@/components/dashboard/completed-tasks-popup";
import { ShareGroupsDialog } from "@/components/share/share-groups-dialog";
import type { UpcomingTask } from "@/lib/db/upcoming";
import type { CompletedTask } from "@/lib/db/completed";

/** Dropdown chứa toàn bộ tiện ích phụ, mở bằng nút 3 gạch. */
export function DashboardMenu({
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
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const exportParams = new URLSearchParams({ filter, group });

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div ref={panelRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Mở menu tiện ích"
        aria-expanded={open}
        className="flex size-9 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-700 transition-colors hover:bg-indigo-50"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-indigo-100 bg-white p-2 shadow-xl"
        >
          <div className="border-b border-indigo-100 px-3 py-2">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <User className="size-3.5" aria-hidden />
              <span className="truncate">Đang đăng nhập: {username}</span>
            </p>
          </div>

          <div className="py-1">
            <div className="px-1 py-1">
              <UpcomingTasksPopup tasks={upcomingTasks} />
            </div>

            <div className="px-1 py-1">
              <CompletedTasksPopup tasks={completedTasks} />
            </div>

            <div className="px-1 py-1">
              <PushToggle variant="menu" />
            </div>

            <div className="px-1 py-1">
              <ShareGroupsDialog groups={shareGroups} />
            </div>
            <a
              href={`/api/tasks/export?${exportParams.toString()}`}
              download
              className={itemClass}
            >
              <FileSpreadsheet className="size-4" aria-hidden />
              Xuất Excel
            </a>
          </div>

          <div className="border-t border-indigo-100 pt-1">
            <form action={logout}>
              <button type="submit" className={`${itemClass} text-red-600 hover:bg-red-50`}>
                <LogOut className="size-4" aria-hidden />
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
