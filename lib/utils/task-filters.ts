import type { TaskStatus } from "@/lib/db/schema";

/** One value of the status filter. */
export type TaskFilter = "ALL" | TaskStatus | "OVERDUE";

/** A status filter may hold several values: filter=TODO,IN_PROGRESS. */
export type TaskFilters = TaskFilter[];

const VALID_FILTERS = new Set<TaskFilter>([
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "OVERDUE",
]);

/**
 * Parse the comma-separated `filter` URL param into valid, de-duplicated values.
 * Shared by the client filter UI and the server pages, so it lives here rather
 * than next to the database queries.
 */
export function parseTaskFilters(raw: string | string[] | undefined): TaskFilters {
  const text = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const values = text
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter((value): value is TaskFilter => VALID_FILTERS.has(value as TaskFilter));
  const unique = [...new Set(values)];
  if (unique.length === 0 || unique.includes("ALL")) return ["ALL"];
  return unique;
}

/** Serialise filters back into the URL param (empty when everything is shown). */
export function taskFiltersParam(filters: TaskFilters): string {
  return filters.includes("ALL") ? "" : filters.join(",");
}
