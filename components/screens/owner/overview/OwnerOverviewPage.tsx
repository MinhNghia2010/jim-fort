import { FiveMonthBarChart } from "@/components/FiveMonthBarChart"
import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import {
  currencyFormatter,
  type OwnerOverviewPageProps,
} from "@/lib/owner-overview"

import { EquipmentOverviewCard } from "./EquipmentOverviewCard"
import { FacilityDistributionCard } from "./FacilityDistributionCard"
import { MembershipTypesCard } from "./MembershipTypesCard"
import { RevenueOverview } from "./RevenueOverview"

function describeMonthlyGrowth(growth: number | undefined, fallback: string) {
  if (growth === undefined) return fallback
  if (growth === 0) return "Same as last month"

  return `${Math.abs(growth)}% ${growth > 0 ? "higher" : "lower"} than last month`
}

export function OwnerOverviewPage({
  totalRevenue,
  previousRevenue,
  revenueChange,
  revenueGrowth,
  periodLabel,
  totalMembers,
  memberGrowth,
  monthlyRevenue,
  monthlyRevenueGrowth,
  revenueByMonth,
  membersByMonth,
  averageMonthlyMetrics,
  facilityDistribution,
  membershipTypes,
  totalActiveMemberships,
  equipmentRooms,
  equipmentStatusCounts,
}: OwnerOverviewPageProps) {
  return (
    <PageShell
      title="Overview"
      description="Track revenue, membership trends, and facility activity."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <RevenueOverview
          totalRevenue={totalRevenue}
          previousRevenue={previousRevenue}
          revenueChange={revenueChange}
          growth={revenueGrowth}
          periodLabel={periodLabel}
        />
        <MetricStrip
          label="Current month"
          className="content-center"
          items={[
            {
              label: "Revenue this month",
              value: currencyFormatter.format(monthlyRevenue),
              description: describeMonthlyGrowth(
                monthlyRevenueGrowth,
                "Membership payments"
              ),
            },
            {
              label: "Active members",
              value: totalMembers,
              description: describeMonthlyGrowth(
                memberGrowth,
                "Members with active subscriptions"
              ),
            },
          ]}
        />
      </div>

      <section aria-labelledby="owner-trends" className="flex flex-col gap-4">
        <h2 id="owner-trends" className="text-xl font-semibold">
          Revenue and membership trends
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <FiveMonthBarChart
            title="Revenue by month"
            metricLabel="Revenue"
            valueFormat="currency"
            data={revenueByMonth}
            detailsHref="/revenue"
          />
          <FiveMonthBarChart
            title="New members by month"
            metricLabel="New members"
            data={membersByMonth}
            detailsHref="/members"
          />
        </div>
        <MetricStrip
          label="Monthly averages"
          items={averageMonthlyMetrics.map((metric) => ({
            label: metric.label,
            value: metric.value,
            description: metric.detail ?? "Five-month average",
          }))}
        />
      </section>

      <section aria-labelledby="owner-facilities" className="flex flex-col gap-4">
        <h2 id="owner-facilities" className="text-xl font-semibold">
          Facilities and plans
        </h2>
        <FacilityDistributionCard
          title="Room usage"
          description="Room share across active memberships"
          items={facilityDistribution}
          detailsHref="/facility"
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <MembershipTypesCard
            memberships={membershipTypes}
            totalActive={totalActiveMemberships}
          />
          <EquipmentOverviewCard
            rooms={equipmentRooms}
            statusCounts={equipmentStatusCounts}
          />
        </div>
      </section>
    </PageShell>
  )
}
