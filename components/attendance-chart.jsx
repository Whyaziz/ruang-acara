"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

const config = { count: { label: "Check-in", color: "var(--chart-1)" } };
const shortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const dateLabel = (day) => shortDate.format(new Date(day));

export function AttendanceChart({ data }) {
  const upperBound = Math.max(1, ...data.map(({ count }) => count));
  const total = data.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="relative">
      <p className="sr-only">{total} check-in dalam 14 hari terakhir.</p>
      <ChartContainer config={config} className="h-52 w-full sm:h-64">
        <AreaChart accessibilityLayer data={data} margin={{ left: 0, right: 12, top: 8, bottom: 0 }}>
          <defs><linearGradient id="attendance-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="5%" stopColor="var(--color-count)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-count)" stopOpacity={0.03} />
          </linearGradient></defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickFormatter={dateLabel} minTickGap={30} tickMargin={10} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} domain={[0, upperBound]} width={34} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={dateLabel} indicator="dot" />} />
          <Area dataKey="count" type="monotone" fill="url(#attendance-fill)" stroke="var(--color-count)" strokeWidth={2} isAnimationActive={false} />
        </AreaChart>
      </ChartContainer>
      {total === 0 && <p className="pointer-events-none absolute inset-0 grid place-items-center pb-5 text-center text-sm text-muted-foreground">
        Belum ada check-in pada periode ini.
      </p>}
    </div>
  );
}
