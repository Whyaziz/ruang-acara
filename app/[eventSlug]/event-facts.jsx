import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { dateLabel } from "@/lib/format";

export function EventFacts({ event }) {
  const facts = [
    { label: "Mulai", value: dateLabel(event.starts_at), Icon: CalendarDays },
    { label: "Selesai", value: dateLabel(event.ends_at), Icon: Clock3 },
    { label: "Lokasi", value: event.location, Icon: MapPin },
  ];
  return <dl className="grid gap-4">
    {facts.map(({ label, value, Icon }) => <div key={label} className="flex min-w-0 items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-600">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold break-words text-slate-900">{value}</dd>
      </div>
    </div>)}
  </dl>;
}

