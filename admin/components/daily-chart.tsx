import { formatCount, formatDay } from "@/lib/format";
import { readAxisMaximum } from "./daily-chart-scale";

export type ChartSeries = { label: string; color: string };
export type ChartDay = { day: string; values: number[] };
type DailyChartProps = { title: string; series: ChartSeries[]; days: ChartDay[] };

// Adds up every series for one day.
function sumDay(day: ChartDay) {
  return day.values.reduce((sum, value) => sum + value, 0);
}

// Explains the colors when a chart has more than one series.
function ChartLegend({ series }: { series: ChartSeries[] }) {
  return (
    <ul className="flex flex-wrap gap-4 text-sm text-secondary">
      {series.map(({ label, color }) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

// Shows one day's exact numbers above its column on hover or keyboard focus.
function ColumnTooltip({ day, series, alignment }: { day: ChartDay; series: ChartSeries[]; alignment: string }) {
  return (
    <div className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border bg-background px-3 py-2 text-xs shadow-sm group-hover:block group-focus-visible:block ${alignment}`}>
      <p className="mb-1">{formatDay(day.day)}</p>
      {series.map(({ label, color }, index) => (
        <p key={label} className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-3" style={{ background: color }} />
          <strong className="text-foreground">{formatCount(day.values[index])}</strong> {label}
        </p>
      ))}
    </div>
  );
}

// Draws one day as a stack of its series, with a hover area as tall as the chart.
function DayColumn({ day, series, maximum, alignment }: { day: ChartDay; series: ChartSeries[]; maximum: number; alignment: string }) {
  const description = series.map(({ label }, index) => `${formatCount(day.values[index])} ${label}`).join(", ");
  return (
    <div tabIndex={0} role="img" aria-label={`${formatDay(day.day)}: ${description}`} className="group relative flex h-full flex-1 items-end justify-center rounded-sm hover:bg-surface focus-visible:bg-surface">
      <div className="flex w-3/5 max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t" style={{ height: `${(sumDay(day) / maximum) * 100}%` }}>
        {series.map(({ label, color }, index) => day.values[index] > 0 && (
          <div key={label} style={{ background: color, flexGrow: day.values[index], flexBasis: 0 }} />
        ))}
      </div>
      <ColumnTooltip day={day} series={series} alignment={alignment} />
    </div>
  );
}

// Keeps tooltips inside the chart by opening them inward near either edge.
function readTooltipAlignment(index: number, dayCount: number) {
  if (index < dayCount / 4) return "left-0";
  return index > (dayCount * 3) / 4 ? "right-0" : "left-1/2 -translate-x-1/2";
}

// Charts daily counts as columns, oldest first.
export function DailyChart({ title, series, days }: DailyChartProps) {
  const maximum = readAxisMaximum(Math.max(...days.map(sumDay)));
  const middle = days[Math.floor(days.length / 2)];
  return (
    <figure className="flex flex-col gap-4 rounded-2xl border bg-background p-5 shadow-sm">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base">{title}</h2>
        {series.length > 1 && <ChartLegend series={series} />}
      </figcaption>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs text-secondary">
        <div aria-hidden="true" className="flex h-48 flex-col justify-between text-right leading-none tabular-nums">
          <span>{formatCount(maximum)}</span><span>{formatCount(maximum / 2)}</span><span>0</span>
        </div>
        <div className="relative h-48">
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            <span className="border-t border-surface-muted" /><span className="border-t border-surface-muted" /><span className="border-t" />
          </div>
          <div className="relative flex h-full items-end">
            {days.map((day, index) => (
              <DayColumn key={day.day} day={day} series={series} maximum={maximum} alignment={readTooltipAlignment(index, days.length)} />
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="col-start-2 flex justify-between">
          <span>{formatDay(days[0].day)}</span><span>{formatDay(middle.day)}</span><span>Today</span>
        </div>
      </div>
    </figure>
  );
}
