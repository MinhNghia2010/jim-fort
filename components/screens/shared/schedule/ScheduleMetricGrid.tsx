import type { LucideIcon } from "lucide-react"

import { SummaryCard } from "@/components/SummaryCard"

type ScheduleMetric = {
  description: string
  icon: LucideIcon
  title: string
  value: number
}

type ScheduleMetricGridProps = {
  metrics: ScheduleMetric[]
}

export function ScheduleMetricGrid({ metrics }: ScheduleMetricGridProps) {
  return (
    <div className="tile-stagger grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      {metrics.map((metric, index) => (
        <SummaryCard
          key={metric.title}
          variant={index === 0 ? "emphasis" : "default"}
          title={metric.title}
          description={metric.description}
          value={metric.value}
          icon={metric.icon}
        />
      ))}
    </div>
  )
}
