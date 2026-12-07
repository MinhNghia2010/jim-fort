import { MetricStrip } from "@/components/MetricStrip"
import { currencyFormatter } from "@/lib/owner-overview"

type ManagerOverviewMetricGridProps = {
  activeMembers: number
  monthlyRevenue: number
  newMembersThisMonth: number
}

export function ManagerOverviewMetricGrid({
  activeMembers,
  monthlyRevenue,
  newMembersThisMonth,
}: ManagerOverviewMetricGridProps) {
  return (
    <MetricStrip
      label="Membership and revenue summary"
      items={[
        { label: "Active members", value: activeMembers },
        { label: "New members this month", value: newMembersThisMonth },
        {
          label: "Revenue this month",
          value: currencyFormatter.format(monthlyRevenue),
        },
      ]}
    />
  )
}
