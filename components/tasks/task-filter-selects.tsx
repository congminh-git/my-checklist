"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { GroupFilter } from "@/lib/db/queries";
import {
  taskFiltersParam,
  type TaskFilter,
  type TaskFilters,
} from "@/lib/utils/task-filters";

const STATUS_OPTIONS: { value: Exclude<TaskFilter, "ALL">; label: string }[] = [
  { value: "TODO", label: "Cần làm" },
  { value: "IN_PROGRESS", label: "Đang làm" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
  { value: "OVERDUE", label: "Quá hạn" },
];

const selectClass =
  "h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-auto";

function summarize(filters: TaskFilters): string {
  if (filters.includes("ALL")) return "Tất cả trạng thái";
  const labels = filters.map(
    (value) => STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value,
  );
  return labels.join(", ");
}

export function TaskFilterSelects({
  status,
  group,
  groups,
  basePath = "/dashboard",
}: {
  status: TaskFilters;
  group: GroupFilter;
  groups: { id: string; name: string; taskCount: number }[];
  basePath?: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<TaskFilters>(status);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const statusKey = status.join(",");
  const [lastStatusKey, setLastStatusKey] = useState(statusKey);
  if (statusKey !== lastStatusKey) {
    // Re-sync when the URL changes (render-time update, no effect needed).
    setLastStatusKey(statusKey);
    setSelected(status);
  }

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

  function apply(nextStatus: TaskFilters, nextGroup: GroupFilter) {
    const query = new URLSearchParams();
    const statusParam = taskFiltersParam(nextStatus);
    if (statusParam) query.set("filter", statusParam);
    if (nextGroup !== "ALL") query.set("group", nextGroup);
    const qs = query.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  function toggle(value: Exclude<TaskFilter, "ALL">) {
    const current = selected.filter((item) => item !== "ALL");
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    setSelected(next.length ? next : ["ALL"]);
  }

  const allSelected = selected.includes("ALL");

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div ref={panelRef} className="relative flex flex-1 flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-500">Trạng thái</span>
        <button
          type="button"
          aria-label="Lọc theo trạng thái"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={`${selectClass} flex items-center justify-between gap-2 text-left`}
        >
          <span className="truncate">{summarize(selected)}</span>
          <ChevronDown
            className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {open ? (
          <div className="absolute left-0 top-full z-30 mt-1 w-full min-w-56 rounded-xl border border-indigo-100 bg-white p-2 shadow-xl sm:w-64">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-indigo-900 hover:bg-indigo-50">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => setSelected(["ALL"])}
                className="size-4 accent-indigo-600"
              />
              Tất cả trạng thái
            </label>
            <div className="my-1 border-t border-indigo-100" />
            {STATUS_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-indigo-900 hover:bg-indigo-50"
              >
                <input
                  type="checkbox"
                  checked={!allSelected && selected.includes(option.value)}
                  onChange={() => toggle(option.value)}
                  className="size-4 accent-indigo-600"
                />
                {option.label}
              </label>
            ))}
            <div className="mt-1 flex justify-end gap-2 border-t border-indigo-100 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelected(["ALL"]);
                  apply(["ALL"], group);
                  setOpen(false);
                }}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
              >
                Xoá lọc
              </button>
              <button
                type="button"
                onClick={() => {
                  apply(selected, group);
                  setOpen(false);
                }}
                className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Áp dụng
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <label className="flex flex-1 flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-500">Nhóm công việc</span>
        <select
          aria-label="Lọc theo nhóm"
          value={group}
          onChange={(event) =>
            apply(selected, event.target.value as GroupFilter)
          }
          className={selectClass}
        >
          <option value="ALL">Tất cả nhóm</option>
          <option value="NONE">Chưa phân nhóm</option>
          {groups.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.taskCount})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
