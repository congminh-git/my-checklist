"use client";

import { logout } from "@/app/actions/auth";
import { CheckSquare, FileSpreadsheet, LogOut, User } from "lucide-react";

export function DashboardHeader({
  username,
  filter = "ALL",
  group = "ALL",
}: {
  username: string;
  filter?: string;
  group?: string;
}) {
  const exportParams = new URLSearchParams({ filter, group });
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <CheckSquare className="size-5" aria-hidden />
        </span>
        <h1 className="truncate text-xl font-semibold tracking-tight text-indigo-950 sm:text-2xl">
          My Tasks
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <span className="hidden items-center gap-1.5 text-sm text-indigo-700 sm:flex">
          <User className="size-4" aria-hidden />
          {username}
        </span>
        <a
          href={`/api/tasks/export?${exportParams.toString()}`}
          download
          className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
        >
          <FileSpreadsheet className="size-4" aria-hidden />
          <span className="hidden sm:inline">Xuất Excel</span>
        </a>
        <form action={logout}>
          <button
            type="submit"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </form>
      </div>
    </header>
  );
}
