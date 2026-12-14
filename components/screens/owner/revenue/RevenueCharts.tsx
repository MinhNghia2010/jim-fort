import { useId } from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Card, CardTitle } from "@/components/ui/card"
import { RollingNumber } from "@/components/RollingNumber"
import { money, percent, type Report } from "./analytics"

type Props = { report: Report; compare: boolean }
type TrendProps = Props & { filterKey: string }

function Change({
  value,
  before,
  points = false,
  lead = false,
}: {
  value: number
  before: number
  points?: boolean
  lead?: boolean
}) {
  const delta = points
    ? value - before
    : before
      ? (100 * (value - before)) / before
      : 0
  const Icon = delta < 0 ? ArrowDown : ArrowUp
  return (
    <span
      className={
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap " +
        (lead
          ? "bg-current/10 text-inherit"
          : delta < 0
            ? "bg-destructive/10 text-destructive"
            : "bg-success-soft text-success")
      }
    >
      {delta !== 0 && <Icon className="size-3" />}
      {!before && !points && value
        ? "New"
        : Math.abs(delta).toFixed(1) + (points ? " pt" : "%")}
    </span>
  )
}

function Sparkline({ values }: { values: number[] }) {
  const id = useId()
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const line = values
    .map((value, index) => {
      const x = (210 * index) / Math.max(1, values.length - 1)
      const y = 23 - (18 * (value - min)) / span
      return (index ? "L" : "M") + x + "," + y
    })
    .join("")
  return (
    <svg
      aria-hidden
      className="chart-sweep mt-auto h-[30px] w-full opacity-85"
      viewBox="0 0 210 30"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".13" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + "L210,30H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function Metrics({ report, compare, filterKey }: TrendProps) {
  const labels = [
    "Revenue",
    "Payments",
    "Average payment",
    "Paying members",
    "Repeat payments",
  ]
  return (
    <div className="tile-stagger grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
      {labels.map((label, i) => {
        const value = report.values[i]
        const formatted =
          i === 0 || i === 2
            ? money(value, i === 2)
            : i === 4
              ? value.toFixed(1) + "%"
              : value.toLocaleString("en-US")
        return (
          <article
            key={label}
            className="summary-metric min-h-40 first:max-md:col-span-2"
          >
            <h2 className="text-[13px] font-semibold opacity-80">{label}</h2>
            <strong className="summary-value font-heading leading-tight font-semibold tracking-tight tabular-nums">
              <RollingNumber key={formatted} value={formatted} />
            </strong>
            {compare && (
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                <Change
                  value={value}
                  before={report.before[i]}
                  points={i === 4}
                  lead={!i}
                />
                <span className={i ? "text-muted-foreground" : "opacity-75"}>
                  vs previous
                </span>
              </div>
            )}
            <div className={"mt-auto " + (i ? "text-chart-1" : "")}>
              <Sparkline
                key={filterKey}
                values={report.series.map((row) => row.values[i])}
              />
            </div>
          </article>
        )
      })}
    </div>
  )
}

const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
})
export function RevenueTrend({
  report,
  compare,
  description,
  filterKey,
}: TrendProps & { description: string }) {
  const id = useId()
  return (
    <Card className="gap-2 px-4 sm:px-5 lg:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Revenue over time</CardTitle>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-4 border-t-2 border-chart-1" />
          This period
          {compare && (
            <>
              <span className="ml-2 w-4 border-t-2 border-dashed" />
              Previous period
            </>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <strong className="text-[32px] leading-tight font-semibold tracking-tight tabular-nums">
          {money(report.values[0])}
        </strong>
        {compare && (
          <Change value={report.values[0]} before={report.before[0]} />
        )}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div className="mt-2 h-72 min-w-0 grow text-xs">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={report.series}
            margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
            title="Revenue over time"
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--chart-1)" stopOpacity=".15" />
                <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={9}
              minTickGap={26}
              tick={{ fill: "var(--muted-foreground)" }}
            />
            <YAxis
              tickLine={false}
              width={50}
              axisLine={false}
              tickFormatter={(v) => compact.format(v)}
              tick={{ fill: "var(--muted-foreground)" }}
            />
            <Tooltip
              content={({ active, payload }) => {
                const point: Report["series"][number] | undefined =
                  payload?.[0]?.payload
                return active && point ? (
                  <div className="rounded-xl bg-popover p-3 text-popover-foreground shadow-lg">
                    <p>
                      {point.key} · {money(point.revenue, true)}
                    </p>
                    {compare && (
                      <p className="text-muted-foreground">
                        {point.previousKey} · {money(point.previous, true)}
                      </p>
                    )}
                  </div>
                ) : null
              }}
            />
            {compare && (
              <Line
                key={"Line:" + filterKey}
                className="chart-sweep"
                type="monotone"
                dataKey="previous"
                stroke="var(--muted-foreground)"
                strokeDasharray="5 6"
                strokeWidth={1.6}
                dot={false}
                isAnimationActive={false}
              />
            )}
            <Area
              key={"Area:" + filterKey}
              className="chart-sweep"
              type="monotone"
              dataKey="revenue"
              stroke="var(--chart-1)"
              strokeWidth={2.25}
              fill={"url(#" + id + ")"}
              fillOpacity={1}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

export function PaymentSplit({ report, compare }: Props) {
  const sum = report.values[0]
  const primary = report.split[0]
  return (
    <Card className="px-5 lg:col-span-4">
      <CardTitle>First vs repeat payments</CardTitle>
      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        {report.split.map((part, i) => (
          <span key={part.name}>
            <b className="mr-1 text-xl font-semibold text-foreground">
              {percent(part.amount, sum)}
            </b>
            {i ? "repeat" : "first"}
          </span>
        ))}
      </div>
      <div className="chart-sweep flex h-2.5 overflow-hidden rounded-full bg-foreground/10">
        {report.split.map((part, i) => (
          <span
            key={part.name}
            className={"chart-progress " + (i ? "bg-[#2f9a7e]" : "bg-chart-1")}
            style={{ width: (sum ? (part.amount / sum) * 100 : 0) + "%" }}
          />
        ))}
      </div>
      <div className="divide-y">
        {report.split.map((part, i) => (
          <div
            key={part.name}
            className="flex flex-wrap items-start justify-between gap-2 py-3"
          >
            <div className="flex gap-2">
              <span
                className={
                  "mt-1 size-2.5 rounded-[3px] " +
                  (i ? "bg-[#2f9a7e]" : "bg-chart-1")
                }
              />
              <div>
                <strong className="font-semibold">{part.name}</strong>
                <p className="text-xs text-muted-foreground">
                  {part.count} {part.count === 1 ? "payment" : "payments"}
                  {part.count > 0 &&
                    ", " + money(part.amount / part.count, true) + " average"}
                </p>
              </div>
            </div>
            <div className="ml-auto grid justify-items-end gap-1">
              <strong className="text-base font-semibold">
                {money(part.amount)}
              </strong>
              {compare && <Change value={part.amount} before={part.previous} />}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-auto rounded-[14px] bg-[var(--surface-2)] p-3 text-xs text-muted-foreground">
        {sum
          ? percent(primary.amount, sum) +
            " of revenue came from members’ first payments."
          : "No revenue recorded for this period."}
      </p>
    </Card>
  )
}
