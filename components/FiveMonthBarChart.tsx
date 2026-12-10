"use client"

import Link from "next/link"
import { useId } from "react"
import { ArrowUpRight } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"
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

const CHART_MARGIN = { top: 12, right: 8, left: 0, bottom: 0 } as const
const CHART_MARGIN_WITH_AVERAGE = { ...CHART_MARGIN, right: 66 } as const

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
  const reducedMotion = usePrefersReducedMotion()
  const hatchId = `hatch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const chartConfig = {
    value: { label: metricLabel, color: "var(--chart-1)" },
  } satisfies ChartConfig

  const chartData = [...data]
    .sort((first, second) => first.monthKey.localeCompare(second.monthKey))
    .slice(-5)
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
          · {description}
        </CardDescription>
        {detailsHref && (
          <CardAction>
            <Button variant="secondary" size="sm" asChild>
              <Link href={detailsHref} aria-label={`${title} details`}>
                Details
                <ArrowUpRight data-icon="inline-end" />
              </Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="mt-auto">
        <figure className="m-0">
          <figcaption className="sr-only">{summary}</figcaption>
          {chartData.length ? (
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[230px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={chartData}
                margin={
                  showAverage && average > 0
                    ? CHART_MARGIN_WITH_AVERAGE
                    : CHART_MARGIN
                }
                barCategoryGap="30%"
              >
                <defs>
                  <pattern
                    id={hatchId}
                    width="7"
                    height="7"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <rect width="7" height="7" fill="var(--hatch-bg)" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="7"
                      stroke="var(--hatch)"
                      strokeWidth="3.5"
                    />
                  </pattern>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="0" />
                <YAxis
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  tickFormatter={(value) =>
                    formatCompactValue(Number(value), valueFormat, currency)
                  }
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  tickFormatter={(month) => String(month).slice(0, 3)}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      className="rounded-xl border-0 bg-primary px-3 py-2 text-primary-foreground shadow-pop"
                      labelClassName="text-primary-foreground"
                      formatter={(value) => (
                        <div className="flex w-full min-w-32 items-center justify-between gap-4">
                          <span className="text-primary-foreground/70">
                            {metricLabel}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatValue(Number(value))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                {showAverage && average > 0 ? (
                  <ReferenceLine
                    y={average}
                    stroke="var(--muted-foreground)"
                    strokeOpacity={0.6}
                    strokeDasharray="4 4"
                    ifOverflow="extendDomain"
                    label={{
                      value: `avg ${formatCompactValue(average, valueFormat, currency)}`,
                      position: "right",
                      fill: "var(--muted-foreground)",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                ) : null}
                <Bar
                  dataKey="value"
                  radius={999}
                  maxBarSize={44}
                  isAnimationActive={!reducedMotion}
                  animationDuration={800}
                  animationEasing="ease-out"
                >
                  {chartData.map((item, index) => (
                    <Cell
                      key={item.monthKey}
                      fill={
                        index === lastIndex
                          ? "var(--chart-1)"
                          : `url(#${hatchId})`
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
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
