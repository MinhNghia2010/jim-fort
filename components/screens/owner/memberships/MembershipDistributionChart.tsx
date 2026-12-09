"use client"

import { useRef } from "react"
import { Cell, Label, Pie, PieChart } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { useInView } from "@/hooks/use-in-view"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"

export interface MembershipDistributionItem {
  name: string
  value: number
  color: string
}

interface MembershipDistributionChartProps {
  data: readonly MembershipDistributionItem[]
  /** Shown in the middle of the donut. Defaults to the sum of values. */
  centerValue?: number
  centerLabel?: string
}

const chartConfig = {
  value: {
    label: "Active members",
  },
} satisfies ChartConfig

export function MembershipDistributionChart({
  data,
  centerValue,
  centerLabel = "active",
}: MembershipDistributionChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const inView = useInView(containerRef)
  const reducedMotion = usePrefersReducedMotion()
  const total = centerValue ?? data.reduce((sum, item) => sum + item.value, 0)

  return (
    <div ref={containerRef} className="size-36 shrink-0">
      {inView || reducedMotion ? (
        <ChartContainer config={chartConfig} className="aspect-square size-36">
          <PieChart accessibilityLayer>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel nameKey="name" />}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={46}
              outerRadius={68}
              paddingAngle={data.length > 1 ? 2 : 0}
              cornerRadius={4}
              strokeWidth={0}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={!reducedMotion}
              animationDuration={900}
              animationEasing="ease-out"
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox)) return null

                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) - 6}
                        className="fill-foreground font-heading text-2xl font-bold"
                      >
                        {total.toLocaleString("en-US")}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) + 14}
                        className="fill-muted-foreground text-[11px] font-semibold tracking-wide uppercase"
                      >
                        {centerLabel}
                      </tspan>
                    </text>
                  )
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      ) : null}
    </div>
  )
}
