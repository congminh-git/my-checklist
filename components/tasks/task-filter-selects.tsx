"use client";

import { useRouter } from "next/navigation";
import type { GroupFilter, TaskFilter } from "@/lib/db/queries";

const STATUS_OPTIONS: { value: TaskFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả trạng thái" },
  { value: "TODO", label: "Cần làm" },
  { value: "IN_PROGRESS", label: "Đang làm" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
  { value: "OVERDUE", label: "Quá hạn" },
];

const selectClass =
  "h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-auto";

export function TaskFilterSelects({
  status,
  group,
  groups,
  basePath = "/dashboard",
}: {
  status: TaskFilter;
  group: GroupFilter;
  groups: { id: string; name: string; taskCount: number }[];
  basePath?: string;
}) {
  const router = useRouter();

  function apply(nextStatus: TaskFilter, nextGroup: GroupFilter) {
    const query = new URLSearchParams();
    if (nextStatus !== "ALL") query.set("filter", nextStatus);
    if (nextGroup !== "ALL") query.set("group", nextGroup);
    const qs = query.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <label className="flex flex-1 flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-500">Trạng thái</span>
        <select
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(event) =>
            apply(event.target.value as TaskFilter, group)
          }
          className={selectClass}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-1 flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-500">Nhóm công việc</span>
        <select
          aria-label="Lọc theo nhóm"
          value={group}
          onChange={(event) =>
            apply(status, event.target.value as GroupFilter)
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
