"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { MonthlyMetric } from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

export interface FiveMonthBarChartProps {
  title: string
  data: readonly MonthlyMetric[]
  description?: string
  metricLabel?: string
  valueFormat?: "number" | "currency"
  currency?: string
  detailsHref?: string
  showAverage?: boolean
  className?: string
}

function formatCompactValue(
  value: number,
  valueFormat: "number" | "currency",
  currency: string
) {
  return new Intl.NumberFormat("en-US", {
    compactDisplay: "short",
    maximumFractionDigits: 1,
    notation: "compact",
    ...(valueFormat === "currency" ? { currency, style: "currency" } : {}),
  }).format(value)
}

export function FiveMonthBarChart({
  title,
  data,
  description = "Last 5 months",
  metricLabel = title,
  valueFormat = "number",
  currency = "USD",
  detailsHref,
  showAverage = true,
  className,
}: FiveMonthBarChartProps) {
  const [range, setRange] = useState(5)
  const [selection, select] = useState<string>()
  const [visible, show] = useState(true)
  const chartData = [...data]
    .sort((first, second) => first.monthKey.localeCompare(second.monthKey))
    .slice(-range)
  const lastIndex = chartData.length - 1
  const values = chartData.map((item) => item.value)
  const total = values.reduce((sum, value) => sum + value, 0)
  const average = values.length ? total / values.length : 0
  const formatValue = (value: number) =>
    valueFormat === "currency"
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }).format(value)
      : value.toLocaleString("en-US")
  const selectedIndex = chartData.findIndex(
    (item) => item.monthKey === selection
  )
  const index = selectedIndex < 0 ? lastIndex : selectedIndex
  const active = chartData[index]
  const peak = Math.max(1, ...values)
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(peak / 4)) / 2)
  const step = Math.ceil(peak / 4 / unit) * unit
  const ceiling = step * 4
  const position = (value: number) => `${(100 * value) / ceiling}%`
  const monthLabel = (item: MonthlyMetric) =>
    `${item.month} ${item.monthKey.slice(0, 4)}`
  function activate(key: string) {
    select(key)
    show(true)
  }
  const summary = chartData.length
    ? `${metricLabel}: ${chartData
        .map((item) => `${item.month} ${formatValue(item.value)}`)
        .join(", ")}.`
    : `${metricLabel}: no data yet.`

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          <span className="font-semibold text-foreground tabular-nums">
            {formatValue(total)}
          </span>{" "}
          · {range === 5 ? description : "last 3 months"}
        </CardDescription>
        <CardAction className="flex items-center gap-1">
          {data.length >= 5 && (
            <div
              role="group"
              aria-label={title + " period"}
              className="month-range"
            >
              {[3, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={`Last ${n} months`}
                  aria-pressed={range === n}
                  onClick={() => {
                    setRange(n)
                    select(undefined)
                    show(true)
                  }}
                >
                  {n}M
                </button>
              ))}
            </div>
          )}
          {detailsHref && (
            <Button variant="secondary" size="sm" asChild>
              <Link href={detailsHref} aria-label={`${title} details`}>
                <span className="hidden @[380px]/card-header:inline">
                  Details
                </span>
                <ArrowUpRight />
              </Link>
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="mt-auto">
        <figure className="m-0">
          <figcaption className="sr-only">{summary}</figcaption>
          {active ? (
            <div
              className="month-chart"
              role="group"
              aria-label={title + " by month"}
            >
              {[0, 1, 2, 3, 4].map((tick) => (
                <div
                  aria-hidden="true"
                  key={tick}
                  className="month-grid"
                  style={{ bottom: tick * 25 + "%" }}
                >
                  <span>
                    {formatCompactValue(tick * step, valueFormat, currency)}
                  </span>
                </div>
              ))}
              {chartData.map((item, i) => (
                <button
                  type="button"
                  key={item.monthKey}
                  aria-label={monthLabel(item) + ", " + formatValue(item.value)}
                  aria-pressed={index === i}
                  tabIndex={index === i ? 0 : -1}
                  onMouseEnter={() => activate(item.monthKey)}
                  onFocus={() => activate(item.monthKey)}
                  onClick={() => activate(item.monthKey)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") show(false)
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                      return
                    event.preventDefault()
                    const next =
                      (i +
                        (event.key === "ArrowLeft" ? -1 : 1) +
                        chartData.length) %
                      chartData.length
                    const buttons =
                      event.currentTarget.parentElement?.querySelectorAll(
                        "button"
                      )
                    buttons?.[next]?.focus({ preventScroll: true })
                    activate(chartData[next].monthKey)
                  }}
                >
                  <span
                    className="month-bar"
                    style={{
                      height: position(item.value),
                      animationDelay: i * 45 + "ms",
                    }}
                  />
                  <span className="month-label">{item.month.slice(0, 3)}</span>
                </button>
              ))}
              <div
                className="month-highlight"
                hidden={!active.value}
                style={{
                  left: ((index + 0.5) * 100) / chartData.length + "%",
                  height: position(active.value),
                  width: `min(30px, ${66 / chartData.length}%)`,
                }}
              />
              {showAverage && average > 0 && (
                <div
                  className="month-average"
                  data-align={index > lastIndex / 2 ? "left" : "right"}
                  style={{ bottom: position(average) }}
                >
                  <span>
                    Avg {formatCompactValue(average, valueFormat, currency)}
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="month-tip"
                style={{
                  opacity: visible ? 1 : 0,
                  left: `clamp(64px, ${((index + 0.5) * 100) / chartData.length}%, 100% - 64px)`,
                  bottom: position(active.value),
                }}
              >
                <span>{monthLabel(active)}</span>
                <strong>{formatValue(active.value)}</strong>
              </div>
            </div>
          ) : (
            <div className="flex h-[230px] items-center justify-center rounded-2xl bg-foreground/[0.03] text-sm text-muted-foreground">
              No data yet
            </div>
          )}
        </figure>
      </CardContent>
    </Card>
  )
}
