import type { TaskStatus } from "@/lib/db/schema";
import type { ChartData } from "@/lib/db/analytics";
import { STATUS_LABELS } from "@/lib/utils/tasks";

const STATUS_COLORS: Record<TaskStatus, string> = {
  TODO: "#94a3b8",
  IN_PROGRESS: "#0ea5e9",
  COMPLETED: "#10b981",
  CANCELLED: "#f43f5e",
};

const STATUS_ORDER: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

function DonutChart({ totals, total }: { totals: ChartData["totals"]; total: number }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const segments = STATUS_ORDER.map((status) => ({
    status,
    count: totals[status],
    dash: (totals[status] / total) * circumference,
  })).reduce<{ status: TaskStatus; dash: number; offset: number }[]>(
    (acc, item) => {
      if (!item.count) return acc;
      const previous = acc[acc.length - 1];
      acc.push({
        status: item.status,
        dash: item.dash,
        offset: previous ? previous.offset + previous.dash : 0,
      });
      return acc;
    },
    [],
  );

  return (
    <section
      aria-label="Biểu đồ phân bố trạng thái"
      className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-indigo-950">
        Phân bố trạng thái
      </h2>
      {total === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Chưa có dữ liệu.</p>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
          <div className="relative size-36 shrink-0">
            <svg viewBox="0 0 140 140" className="size-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#eef2ff"
                strokeWidth="18"
              />
              {segments.map(({ status, dash, offset }) => (
                <circle
                  key={status}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={STATUS_COLORS[status]}
                  strokeWidth="18"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold text-indigo-950">{total}</span>
              <span className="text-[11px] text-slate-500">công việc</span>
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center gap-2 text-xs">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[status] }}
                />
                <span className="text-slate-600">{STATUS_LABELS[status]}</span>
                <span className="font-semibold tabular-nums text-indigo-950">
                  {totals[status]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function GroupBarChart({ groupNames }: { groupNames: ChartData["groupNames"] }) {
  const max = Math.max(1, ...groupNames.map((g) => g.count));
  return (
    <section
      aria-label="Biểu đồ công việc theo nhóm"
      className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-indigo-950">Công việc theo nhóm</h2>
      {groupNames.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Chưa có dữ liệu.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {groupNames.map((group) => (
            <li key={group.name} className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate text-xs text-slate-600" title={group.name}>
                {group.name}
              </span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-indigo-50">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{ width: `${(group.count / max) * 100}%` }}
                />
              </div>
              <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-indigo-950">
                {group.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DeadlineChart({ deadlines }: { deadlines: ChartData["deadlines"] }) {
  const max = Math.max(1, ...deadlines.map((d) => d.count));
  return (
    <section
      aria-label="Biểu đồ hạn chót theo thời gian"
      className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-indigo-950">
        Hạn chót theo thời gian
      </h2>
      <div className="mt-4 flex h-36 items-end gap-1 overflow-x-auto pb-1 sm:gap-2">
        {deadlines.map((point, index) => (
          <div
            key={`${point.label}-${index}`}
            className="flex h-full min-w-6 flex-1 flex-col items-center justify-end gap-1"
            title={`${point.label}: ${point.count} hạn chót`}
          >
            <div className="flex min-h-0 w-full flex-1 items-end">
              <div
                className="w-full rounded-t bg-amber-400"
                style={{ height: `${(point.count / max) * 100}%` }}
              />
            </div>
            <span className="max-w-full truncate text-[9px] text-slate-500">
              {point.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CompletionCard({ rate, total }: { rate: number; total: number }) {
  const color = rate >= 70 ? "#10b981" : rate >= 40 ? "#f59e0b" : "#6366f1";
  return (
    <section
      aria-label="Tỷ lệ hoàn thành"
      className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-indigo-950">Tỷ lệ hoàn thành</h2>
      <p className="mt-1 text-xs text-slate-500">
        Trên {total} công việc trong kỳ
      </p>
      <div className="mt-4 flex items-center gap-4">
        <div className="relative size-20 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#eef2ff" strokeWidth="10" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(rate / 100) * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-indigo-950">
            {rate}%
          </span>
        </div>
        <div className="text-xs text-slate-600">
          <p>
            Đã xong:{" "}
            <span className="font-semibold text-emerald-700">
              {Math.round((rate / 100) * total)}
            </span>
          </p>
          <p className="mt-1">
            Chưa xong:{" "}
            <span className="font-semibold text-indigo-700">
              {total - Math.round((rate / 100) * total)}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function ExtraCharts({ chart }: { chart: ChartData }) {
  const total = Object.values(chart.totals).reduce((sum, n) => sum + n, 0);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DonutChart totals={chart.totals} total={total} />
        <CompletionCard rate={chart.completionRate} total={total} />
      </div>
      <GroupBarChart groupNames={chart.groupNames} />
      <DeadlineChart deadlines={chart.deadlines} />
    </>
  );
}
