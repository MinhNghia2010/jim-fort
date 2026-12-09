"use client"

import { useId, useRef } from "react"
import Link from "next/link"
import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react"
import {
  Area,
  AreaChart,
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
import { useInView } from "@/hooks/use-in-view"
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
  /** "area" suits continuous trends such as revenue; "bar" suits counts. */
  variant?: "bar" | "area"
  /** Draws a dashed line at the period average. */
  showAverage?: boolean
  className?: string
}

const CHART_HEIGHT = "h-[220px]"
const CHART_MARGIN = { top: 12, right: 8, left: 0, bottom: 0 } as const
const ANIMATION_MS = 900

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

function getChange(current: number, previous: number | undefined) {
  if (previous === undefined) return null
  if (previous === 0) return current === 0 ? 0 : null

  return Math.round(((current - previous) / previous) * 1000) / 10
}

export function FiveMonthBarChart({
  title,
  data,
  description = "Last 5 months",
  metricLabel = title,
  valueFormat = "number",
  currency = "USD",
  detailsHref,
  variant = "bar",
  showAverage = true,
  className,
}: FiveMonthBarChartProps) {
  const containerRef = useRef<HTMLElement>(null)
  const inView = useInView(containerRef)
  const reducedMotion = usePrefersReducedMotion()
  const gradientId = `trend-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`

  const chartConfig = {
    value: { label: metricLabel, color: "var(--chart-1)" },
  } satisfies ChartConfig

  const chartData = [...data]
    .sort((first, second) => first.monthKey.localeCompare(second.monthKey))
    .slice(-5)
  const formatValue = (value: number) =>
    valueFormat === "currency"
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }).format(value)
      : value.toLocaleString("en-US")

  const latest = chartData.at(-1)
  const previous = chartData.at(-2)
  const change = latest ? getChange(latest.value, previous?.value) : null
  const average = chartData.length
    ? chartData.reduce((sum, item) => sum + item.value, 0) / chartData.length
    : 0
  const hasData = chartData.some((item) => item.value > 0)
  const lastIndex = chartData.length - 1

  const summary = latest
    ? `${title}: ${formatValue(latest.value)} in ${latest.month}${
        change !== null
          ? `, ${change >= 0 ? "up" : "down"} ${Math.abs(change)}% from ${previous?.month}`
          : ""
      }.`
    : `${title}: no data yet.`

  const animationProps = {
    isAnimationActive: !reducedMotion,
    animationDuration: ANIMATION_MS,
    animationEasing: "ease-out" as const,
  }

  const tooltip = (
    <ChartTooltip
      cursor={
        variant === "bar"
          ? { fill: "var(--muted)", radius: 8 }
          : { stroke: "var(--border)", strokeDasharray: "4 4" }
      }
      content={
        <ChartTooltipContent
          indicator="dot"
          formatter={(value) => (
            <div className="flex w-full min-w-32 items-center justify-between gap-4">
              <span className="text-muted-foreground">{metricLabel}</span>
              <span className="font-semibold tabular-nums">
                {formatValue(Number(value))}
              </span>
            </div>
          )}
        />
      }
    />
  )

  const axes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 6" />
      <YAxis
        width={48}
        tickLine={false}
        axisLine={false}
        tickMargin={6}
        tickCount={4}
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
      {showAverage && hasData ? (
        <ReferenceLine
          y={average}
          stroke="var(--muted-foreground)"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
          label={{
            value: "avg",
            position: "insideTopRight",
            fill: "var(--muted-foreground)",
            fontSize: 11,
          }}
        />
      ) : null}
    </>
  )

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {detailsHref && (
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href={detailsHref} aria-label={`${title} details`}>
                Details
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {latest ? (
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-heading text-3xl leading-none font-bold tracking-tight tabular-nums">
              {formatValue(latest.value)}
            </span>
            {change !== null ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                  change < 0
                    ? "bg-destructive/10 text-destructive"
                    : "bg-success/10 text-success"
                )}
              >
                {change < 0 ? (
                  <TrendingDown aria-hidden="true" className="size-3.5" />
                ) : (
                  <TrendingUp aria-hidden="true" className="size-3.5" />
                )}
                {change > 0 ? "+" : change < 0 ? "−" : ""}
                {Math.abs(change)}%
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">
              {latest.month}
              {previous ? ` vs ${previous.month}` : ""}
            </span>
          </div>
        ) : null}

        <figure ref={containerRef} className="m-0">
          <figcaption className="sr-only">{summary}</figcaption>
          {!hasData ? (
            <div
              className={cn(
                "grid place-items-center rounded-lg border border-dashed text-sm text-muted-foreground",
                CHART_HEIGHT
              )}
            >
              No data yet
            </div>
          ) : inView || reducedMotion ? (
            <ChartContainer
              config={chartConfig}
              className={cn("aspect-auto w-full", CHART_HEIGHT)}
            >
              {variant === "area" ? (
                <AreaChart
                  accessibilityLayer
                  data={chartData}
                  margin={CHART_MARGIN}
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--color-value)"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--color-value)"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  {axes}
                  {tooltip}
                  <Area
                    dataKey="value"
                    type="monotone"
                    stroke="var(--color-value)"
                    strokeWidth={2.5}
                    fill={`url(#${gradientId})`}
                    dot={{
                      r: 3.5,
                      fill: "var(--card)",
                      stroke: "var(--color-value)",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: "var(--color-value)",
                      stroke: "var(--card)",
                      strokeWidth: 3,
                    }}
                    {...animationProps}
                  />
                </AreaChart>
              ) : (
                <BarChart
                  accessibilityLayer
                  data={chartData}
                  margin={CHART_MARGIN}
                  barSize={28}
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--brand)" />
                      <stop offset="100%" stopColor="var(--primary)" />
                    </linearGradient>
                  </defs>
                  {axes}
                  {tooltip}
                  <Bar
                    dataKey="value"
                    radius={[8, 8, 3, 3]}
                    {...animationProps}
                  >
                    {chartData.map((item, index) => (
                      <Cell
                        key={item.monthKey}
                        fill={`url(#${gradientId})`}
                        fillOpacity={index === lastIndex ? 1 : 0.38}
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ChartContainer>
          ) : (
            <div aria-hidden="true" className={CHART_HEIGHT} />
          )}
        </figure>
      </CardContent>
    </Card>
  )
}
