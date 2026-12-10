"use client"

import { Cell, Label, Pie, PieChart } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

export interface MembershipDistributionItem {
  name: string
  value: number
  color: string
}

interface MembershipDistributionChartProps {
  data: readonly MembershipDistributionItem[]
  centerValue?: string
  centerLabel?: string
  className?: string
}

const chartConfig = {
  value: {
    label: "Active members",
  },
} satisfies ChartConfig

export function MembershipDistributionChart({
  data,
  centerValue,
  centerLabel,
  className,
}: MembershipDistributionChartProps) {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <ChartContainer
      config={chartConfig}
      className={cn("aspect-square size-36 shrink-0", className)}
    >
      <PieChart accessibilityLayer>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel nameKey="name" />}
        />
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="68%"
          outerRadius="100%"
          paddingAngle={2}
          cornerRadius={3}
          startAngle={90}
          endAngle={-270}
          stroke="none"
          isAnimationActive={!reducedMotion}
          animationDuration={900}
        >
          {data.map((item) => (
            <Cell key={item.name} fill={item.color} />
          ))}
          {centerValue ? (
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null
                const { cx, cy } = viewBox as { cx: number; cy: number }

                return (
                  <text x={cx} y={cy} textAnchor="middle">
                    <tspan
                      x={cx}
                      y={centerLabel ? cy - 2 : cy + 8}
                      className="fill-foreground font-heading text-2xl font-semibold"
                    >
                      {centerValue}
                    </tspan>
                    {centerLabel ? (
                      <tspan
                        x={cx}
                        y={cy + 16}
                        className="fill-muted-foreground text-[11px] font-medium"
                      >
                        {centerLabel}
                      </tspan>
                    ) : null}
                  </text>
                )
              }}
            />
          ) : null}
        </Pie>
      </PieChart>
    </ChartContainer>
  )
}
