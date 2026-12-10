import { FiveMonthBarChart } from "@/components/FiveMonthBarChart"
import type { MonthlyMetric } from "@/lib/owner-overview"

type ManagerOverviewChartsProps = {
  memberData: MonthlyMetric[]
  revenueData: MonthlyMetric[]
}

export function ManagerOverviewCharts({
  memberData,
  revenueData,
}: ManagerOverviewChartsProps) {
  return (
    <section
      aria-label="Revenue and new members"
      className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
    >
      <FiveMonthBarChart
        title="Revenue"
        description="last 5 months"
        metricLabel="Revenue"
        valueFormat="currency"
        data={revenueData}
        detailsHref="/subscriptions"
      />
      <FiveMonthBarChart
        title="New members"
        description="last 5 months"
        metricLabel="Members"
        data={memberData}
        detailsHref="/members"
      />
    </section>
  )
}
