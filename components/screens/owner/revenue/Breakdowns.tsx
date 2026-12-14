import { useState } from "react"
import { Card, CardTitle } from "@/components/ui/card"
import { TopMembers } from "./TopMembers"
import { money, percent, timing, type Report } from "./analytics"
import { ChartSegment } from "@/components/ChartSegment"

type MethodsProps = { report: Report; methodNames: readonly string[] }

function Methods({ report, methodNames }: MethodsProps) {
  const sum = report.values[0]
  // Keep every arc mounted in a fixed order so missing methods can shrink to zero.
  const amounts = new Map(
    report.methods.map((item) => [item.name, item.amount])
  )
  const parts = methodNames.map((name, i) => ({
    name,
    amount: amounts.get(name) ?? 0,
    color: `var(--chart-${(i % 5) + 1})`,
  }))
  const visibleParts = parts.filter((part) => amounts.has(part.name))
  const arcs = parts.map((part, i) => {
    const subtotal = parts
      .slice(0, i + 1)
      .reduce((total, item) => total + item.amount, 0)
    return { ...part, end: sum ? Math.min(100, (subtotal / sum) * 100) : 0 }
  })
  return (
    <Card className="px-5 lg:col-span-5">
      <CardTitle>Payment methods</CardTitle>
      <div className="flex grow flex-wrap items-center justify-center gap-6 py-4">
        <div className="relative grid size-44 place-content-center text-center">
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full -rotate-90"
            viewBox="0 0 100 100"
            fill="none"
            strokeWidth="12"
          >
            <circle cx="50" cy="50" r="44" className="stroke-foreground/10" />
            {/* Layer cumulative arcs back to front so adjacent slices share an edge. */}
            {arcs.reverse().map((arc) => (
              <circle
                key={arc.name}
                className="payment-arc"
                cx="50"
                cy="50"
                r="44"
                pathLength="100"
                stroke={arc.color}
                strokeDasharray="100"
                strokeDashoffset={100 - arc.end}
              />
            ))}
          </svg>
          <strong className="text-xl font-semibold">
            {report.current.length}
          </strong>
          <span className="text-xs text-muted-foreground">payments</span>
        </div>
        <div className="grid min-w-0 flex-[1_1_165px] gap-5">
          {visibleParts.map((part) => (
            <div className="flex items-center gap-2" key={part.name}>
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: part.color }}
              />
              <div className="min-w-0 grow wrap-anywhere">
                {part.name}
                <p className="text-xs text-muted-foreground">
                  {money(part.amount)}
                </p>
              </div>
              <b className="font-semibold">{percent(part.amount, sum)}</b>
            </div>
          ))}
          {!visibleParts.length && "No payments in this period."}
        </div>
      </div>
    </Card>
  )
}

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
function Timing({ report }: { report: Report }) {
  const [mode, setMode] = useState("Weekday")
  const [selected, setSelected] = useState<number | null>(null)
  const hourly = mode === "Hour"
  const values = timing(report.current, hourly)
  const max = Math.max(...values)
  const peak = values.indexOf(max)
  const index = selected ?? peak
  const label = (i: number) =>
    hourly ? String(i).padStart(2, "0") + ":00" : weekdays[i]
  const sum = report.values[0]
  const first = values.slice(0, hourly ? 12 : 5).reduce((a, b) => a + b, 0)
  return (
    <Card className="px-5 lg:col-span-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>When members pay</CardTitle>
        <ChartSegment
          label="Group payments by"
          options={["Weekday", "Hour"]}
          value={mode}
          onChange={(value) => {
            setSelected(null)
            setMode(value)
          }}
        />
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {sum ? (
          <>
            <strong className="font-semibold text-foreground">
              {selected === null ? "Peak · " : ""}
              {label(index)}
            </strong>
            {money(values[index])}
            <span>{percent(values[index], sum)} of revenue</span>
          </>
        ) : (
          "No revenue recorded."
        )}
      </div>
      <div
        key={mode}
        className="mb-6 flex min-h-44 grow border-b"
        onPointerLeave={() => setSelected(null)}
      >
        {values.map((value, i) => (
          <button
            key={i}
            type="button"
            aria-label={label(i) + " " + money(value)}
            className="relative flex min-w-0 flex-1 items-end justify-center"
            onPointerEnter={() => setSelected(i)}
            onFocus={() => setSelected(i)}
            onClick={() => setSelected(i)}
            onBlur={() => setSelected(null)}
          >
            <span
              className={
                "timing-bar w-3/4 max-w-7 rounded-t-md " +
                (index === i ? "bg-chart-1" : "bg-chart-1/35")
              }
              style={{
                animationDelay: i * (hourly ? 16 : 50) + "ms",
                height: (max ? (value / max) * 100 : 0) + "%",
              }}
            />
            <span className="absolute top-full mt-2 text-[11px] text-muted-foreground">
              {hourly ? (i % 6 === 0 ? i : "") : label(i)}
            </span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 divide-x border-t pt-3 text-xs text-muted-foreground">
        {[
          [hourly ? "AM" : "Weekdays", percent(first, sum)],
          [hourly ? "PM" : "Weekend", percent(sum - first, sum)],
          ["Peak share", percent(max, sum)],
        ].map(([name, value]) => (
          <div key={name} className="pl-3 first:pl-0">
            {name}
            <strong className="block text-lg font-semibold text-foreground">
              {value}
            </strong>
          </div>
        ))}
      </div>
    </Card>
  )
}

export function Breakdowns({
  report,
  methodNames,
  live,
}: MethodsProps & {
  live: boolean
}) {
  return (
    <>
      <Card className="gap-5 px-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Top membership packages</CardTitle>
          <span className="text-xs text-muted-foreground">
            Share of revenue
          </span>
        </div>
        {report.packages.slice(0, 5).map((item) => (
          <div key={item.name} className="grid gap-2">
            <div className="flex flex-wrap items-center gap-3 text-[13px]">
              <span className="mr-auto wrap-anywhere">{item.name}</span>
              <b className="font-semibold">{money(item.amount)}</b>
              <span className="w-10 text-right text-xs text-muted-foreground">
                {percent(item.amount, report.values[0])}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-foreground/5">
              <div
                className="chart-progress h-full rounded-full bg-chart-1"
                style={{
                  width: report.values[0]
                    ? (item.amount / report.values[0]) * 100 + "%"
                    : "0%",
                }}
              />
            </div>
            <span className="text-xs text-muted-foreground">
              {item.count} {item.count === 1 ? "payment" : "payments"}
            </span>
          </div>
        ))}
        {!report.packages.length && (
          <p className="text-muted-foreground">
            No packages sold in this period.
          </p>
        )}
      </Card>
      <Methods report={report} methodNames={methodNames} />
      <TopMembers report={report} live={live} />
      <Timing report={report} />
    </>
  )
}
