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
      aria-label="Revenue and member trends"
      className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
    >
      <FiveMonthBarChart
        variant="area"
        title="Revenue"
        description="Your facilities · last 5 months"
        metricLabel="Revenue"
        valueFormat="currency"
        data={revenueData}
        detailsHref="/subscriptions"
      />
      <FiveMonthBarChart
        title="New members"
        description="Your facilities · last 5 months"
        metricLabel="Members"
        data={memberData}
        detailsHref="/members"
      />
    </section>
  )
}
