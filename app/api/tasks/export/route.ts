import { getSession } from "@/lib/auth";
import {
  getTasksForExport,
} from "@/lib/db/export";
import type { GroupFilter, TaskFilter } from "@/lib/db/queries";

export const instant = false;

const VALID_FILTERS: TaskFilter[] = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "OVERDUE",
];

const STATUS_LABELS: Record<string, string> = {
  TODO: "Cần làm",
  IN_PROGRESS: "Đang làm",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};

function formatDate(value: Date | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value);
}

function safeFilename(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "user";
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const rawFilter = url.searchParams.get("filter") ?? "ALL";
  const filter: TaskFilter = VALID_FILTERS.includes(rawFilter as TaskFilter)
    ? (rawFilter as TaskFilter)
    : "ALL";

  const rawGroup = url.searchParams.get("group") ?? "ALL";
  let groupFilter: GroupFilter = "ALL";
  if (rawGroup === "NONE") {
    groupFilter = "NONE";
  } else if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      rawGroup,
    )
  ) {
    groupFilter = rawGroup;
  }

  try {
    const tasks = await getTasksForExport(session.id, filter, groupFilter);

    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "My Tasks";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Cong viec", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.columns = [
      { header: "Tên công việc", key: "title", width: 40 },
      { header: "Trạng thái", key: "status", width: 18 },
      { header: "Nhóm", key: "group", width: 24 },
      { header: "Ghi chú", key: "notes", width: 50 },
      { header: "Hạn chót", key: "deadline", width: 22 },
      { header: "Hoàn thành lúc", key: "completedAt", width: 22 },
      { header: "Tạo lúc", key: "createdAt", width: 22 },
    ];

    for (const task of tasks) {
      sheet.addRow({
        title: task.title,
        status: STATUS_LABELS[task.status] ?? task.status,
        group: task.groupName ?? "Chưa phân nhóm",
        notes: task.notes ?? "",
        deadline: formatDate(task.deadline),
        completedAt: formatDate(task.completedAt),
        createdAt: formatDate(task.createdAt),
      });
    }

    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" },
    };
    sheet.getRow(1).alignment = { vertical: "middle" };
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.columnCount },
    };
    for (let row = 2; row <= sheet.rowCount; row += 1) {
      sheet.getRow(row).alignment = { vertical: "top", wrapText: true };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const date = new Date().toISOString().slice(0, 10);
    const filename = `checklist-${safeFilename(session.username)}-${date}.xlsx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Export failed:", error);
    return new Response("Không thể xuất file Excel lúc này.", { status: 500 });
  }
}
