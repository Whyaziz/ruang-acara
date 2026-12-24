"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { zone } from "@/lib/format";

const config = { count: { label: "Check-in", color: "var(--chart-1)" } };
const hourMs = 60 * 60 * 1_000;
const hourFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: zone });
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: zone });

function tooltipFormat(_label, payload) {
  const timestamp = payload?.[0]?.payload?.hour;
  if (typeof timestamp !== "number") return null;

  const hour = new Date(timestamp);
  if (!Number.isFinite(hour.getTime())) return null;
  return `${dateFormat.format(hour)}, ${hourFormat.format(hour)} WIB`;
}

export function AttendanceChart({ data }) {
  if (!data.length) {
    return <p className="grid min-h-32 place-items-center rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
      Belum ada check-in pada tanggal event.
    </p>;
  }

  const total = data.reduce((sum, row) => sum + row.count, 0);
  const first = data[0].hour;
  const last = data.at(-1).hour;
  const multipleDays = dateFormat.format(first) !== dateFormat.format(last) || last - first >= 24 * hourMs;
  const tickFormat = multipleDays
    ? (timestamp) => `${dateFormat.format(timestamp)} ${hourFormat.format(timestamp)}`
    : (timestamp) => hourFormat.format(timestamp);

  return <>
    <p className="sr-only">{total} check-in pada tanggal event.</p>
    <ChartContainer config={config} className="h-56 w-full sm:h-64">
      <BarChart accessibilityLayer data={data} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="hour" type="number" scale="time" domain={[first - hourMs, last + hourMs]}
          tickCount={6} tickLine={false} axisLine={false} tickFormatter={tickFormat} minTickGap={20} tickMargin={10} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={30} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={tooltipFormat} indicator="dot" />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  </>;
}
