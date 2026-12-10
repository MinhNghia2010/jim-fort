import Link from "next/link"
import {
  ArrowUpRight,
  BadgePercent,
  CircleDollarSign,
  Users,
  Wallet,
} from "lucide-react"

import { FiveMonthBarChart } from "@/components/FiveMonthBarChart"
import { PageShell } from "@/components/PageShell"
import { PerformanceGaugeCard } from "@/components/PerformanceGaugeCard"
import { SummaryCard } from "@/components/SummaryCard"
import { Button } from "@/components/ui/button"
import {
  currencyFormatter,
  type OwnerOverviewPageProps,
} from "@/lib/owner-overview"

import { EquipmentOverviewCard } from "./EquipmentOverviewCard"
import { FacilityDistributionCard } from "./FacilityDistributionCard"
import { MembershipTypesCard } from "./MembershipTypesCard"

function getRevenuePace(
  revenueByMonth: OwnerOverviewPageProps["revenueByMonth"],
  monthlyRevenue: number
) {
  const values = revenueByMonth.map((item) => item.value)
  const best = Math.max(0, ...values)
  const average = values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0
  const score = best > 0 ? (monthlyRevenue / best) * 100 : 0
  const isAhead = monthlyRevenue >= average

  return {
    score,
    headline: isAhead ? "Ahead of your average" : "Behind your average",
    detail: `${currencyFormatter.format(monthlyRevenue)} this month vs a ${currencyFormatter.format(Math.round(average))} monthly average.`,
  }
}

export function OwnerOverviewPage({
  totalRevenue,
  revenueGrowth,
  periodLabel,
  totalMembers,
  memberGrowth,
  monthlyRevenue,
  monthlyRevenueGrowth,
  revenueByMonth,
  membersByMonth,
  facilityDistribution,
  membershipTypes,
  totalActiveMemberships,
  equipmentRooms,
  equipmentStatusCounts,
}: OwnerOverviewPageProps) {
  const pace = getRevenuePace(revenueByMonth, monthlyRevenue)

  return (
    <PageShell
      title="Overview"
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/members">Members</Link>
          </Button>
          <Button asChild>
            <Link href="/revenue">
              Revenue report
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </Button>
        </>
      }
    >
      <div className="tile-stagger grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Total revenue"
          icon={CircleDollarSign}
          value={currencyFormatter.format(totalRevenue)}
          growth={revenueGrowth}
          growthLabel="vs last period"
          description={periodLabel}
        />
        <SummaryCard
          title="This month"
          icon={Wallet}
          value={currencyFormatter.format(monthlyRevenue)}
          growth={monthlyRevenueGrowth}
          description="Membership payments"
        />
        <SummaryCard
          variant="muted"
          title="Active members"
          icon={Users}
          value={totalMembers.toLocaleString("en-US")}
          growth={memberGrowth}
          description="With a live plan"
        />
        <SummaryCard
          variant="muted"
          title="Active plans"
          icon={BadgePercent}
          value={totalActiveMemberships.toLocaleString("en-US")}
          description="Running subscriptions"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,2fr)]">
        <PerformanceGaugeCard
          title="Revenue pace"
          score={pace.score}
          scoreLabel="of your best month"
          headline={pace.headline}
          detail={pace.detail}
          linkHref="/revenue"
          linkLabel="See revenue"
        />
        <FiveMonthBarChart
          title="Revenue"
          metricLabel="Revenue"
          valueFormat="currency"
          description="last 5 months"
          data={revenueByMonth}
          detailsHref="/revenue"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <FiveMonthBarChart
          title="New members"
          metricLabel="New members"
          description="last 5 months"
          data={membersByMonth}
          detailsHref="/members"
        />
        <MembershipTypesCard
          memberships={membershipTypes}
          totalActive={totalActiveMemberships}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <FacilityDistributionCard
          title="Room usage"
          description="Share of active memberships"
          items={facilityDistribution}
          detailsHref="/facility"
        />
        <EquipmentOverviewCard
          rooms={equipmentRooms}
          statusCounts={equipmentStatusCounts}
        />
      </div>
    </PageShell>
  )
}
