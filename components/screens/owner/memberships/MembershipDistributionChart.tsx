"use client"

import { Cell, Pie, PieChart } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

export interface MembershipDistributionItem {
  name: string
  value: number
  color: string
}

interface MembershipDistributionChartProps {
  data: readonly MembershipDistributionItem[]
  active: number | null
  select: (index: number | null) => void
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
  active,
  select,
  centerValue,
  centerLabel,
  className,
}: MembershipDistributionChartProps) {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <div className={cn("relative shrink-0", className)}>
      <ChartContainer config={chartConfig} className="aspect-square size-full">
        <PieChart accessibilityLayer>
          <Pie
            onMouseEnter={(_, index) => select(index)}
            onMouseLeave={() => select(null)}
            onClick={(_, index) => select(index)}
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
            {data.map((item, index) => (
              <Cell
                className="cursor-pointer transition-opacity"
                opacity={active === null || active === index ? 1 : 0.32}
                key={item.name}
                fill={item.color}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      {centerValue && (
        <div className="pointer-events-none absolute inset-x-[18%] top-1/2 -translate-y-1/2 text-center">
          <div key={centerLabel} className="animate-rise-sm">
            <strong className="block font-heading text-2xl font-semibold">
              {centerValue}
            </strong>
            <span className="block truncate text-[11px] text-muted-foreground">
              {centerLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
