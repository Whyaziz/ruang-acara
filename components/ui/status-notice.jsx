import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const icons = { success: CircleCheck, danger: CircleAlert, warning: TriangleAlert, info: Info };

export function StatusNotice({ tone, className, children }) {
  const Icon = icons[tone] ?? Info;
  return (
    <div data-tone={tone} role={tone === "danger" ? "alert" : "status"}
      className={cn("status-surface flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm", className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
