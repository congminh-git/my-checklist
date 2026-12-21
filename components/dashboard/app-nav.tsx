import Link from "next/link";
import { CalendarDays, LayoutList, BarChart3 } from "lucide-react";

const LINKS = [
  { href: "/dashboard", label: "Danh sách", icon: LayoutList },
  { href: "/dashboard/calendar", label: "Lịch", icon: CalendarDays },
  { href: "/dashboard/stats", label: "Thống kê", icon: BarChart3 },
];

export function AppNav({ active }: { active: "list" | "calendar" | "stats" }) {
  return (
    <nav
      aria-label="Điều hướng"
      className="mt-4 flex flex-wrap gap-2"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const isActive = active === href.split("/").pop() || (active === "list" && href === "/dashboard");
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors ${
              isActive
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-indigo-100 bg-white text-indigo-700 hover:bg-indigo-50"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
