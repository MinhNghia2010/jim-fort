import Link from "next/link"
import {
  ArrowRight,
  BadgePercent,
  CircleDollarSign,
  Users,
  Wallet,
} from "lucide-react"

import { FiveMonthBarChart } from "@/components/FiveMonthBarChart"
import { PageShell } from "@/components/PageShell"
import { SummaryCard } from "@/components/SummaryCard"
import { Button } from "@/components/ui/button"
import { formatToday, getGreeting } from "@/lib/greeting"
import {
  currencyFormatter,
  type OwnerOverviewPageProps,
} from "@/lib/owner-overview"

import { EquipmentOverviewCard } from "./EquipmentOverviewCard"
import { FacilityDistributionCard } from "./FacilityDistributionCard"
import { MembershipTypesCard } from "./MembershipTypesCard"

function describeRevenue(growth: number | undefined) {
  if (growth === undefined || growth === 0)
    return "Here's how your gym is doing."

  return `Revenue is ${growth > 0 ? "up" : "down"} ${Math.abs(growth)}% on the previous period.`
}

export function OwnerOverviewPage({
  userName,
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
}: OwnerOverviewPageProps & { userName?: string }) {
  return (
    <PageShell
      variant="hero"
      eyebrow={formatToday()}
      title={getGreeting(userName)}
      description={describeRevenue(revenueGrowth)}
      actions={
        <Button asChild size="lg">
          <Link href="/revenue">
            View revenue
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <div className="motion-stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Total revenue"
          description={periodLabel}
          icon={CircleDollarSign}
          value={currencyFormatter.format(totalRevenue)}
          growth={revenueGrowth}
          growthLabel="vs last period"
        />
        <SummaryCard
          title="This month"
          description="Membership payments"
          icon={Wallet}
          value={currencyFormatter.format(monthlyRevenue)}
          growth={monthlyRevenueGrowth}
          growthLabel="vs last month"
        />
        <SummaryCard
          title="Active members"
          description="With a live plan"
          icon={Users}
          value={totalMembers}
          growth={memberGrowth}
          growthLabel="vs last month"
        />
        <SummaryCard
          title="Active plans"
          description="Running subscriptions"
          icon={BadgePercent}
          value={totalActiveMemberships}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <FiveMonthBarChart
          variant="area"
          title="Revenue"
          metricLabel="Revenue"
          valueFormat="currency"
          data={revenueByMonth}
          detailsHref="/revenue"
        />
        <FiveMonthBarChart
          title="New members"
          metricLabel="New members"
          data={membersByMonth}
          detailsHref="/members"
        />
      </div>

      <FacilityDistributionCard
        title="Room usage"
        description="Share of active memberships"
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
    </PageShell>
  )
}
