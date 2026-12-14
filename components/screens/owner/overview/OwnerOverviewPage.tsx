import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { FiveMonthBarChart } from "@/components/FiveMonthBarChart"
import { PageShell } from "@/components/PageShell"
import { PerformanceGaugeCard } from "@/components/PerformanceGaugeCard"
import { OwnerSummary } from "./OwnerSummary"
import { Card, CardTitle, CardDescription } from "@/components/ui/card"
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

function Unavailable({ title }: { title: string }) {
  return (
    <Card className="px-5">
      <CardTitle>{title}</CardTitle>
      <CardDescription>
        Temporarily unavailable. Refresh to try again.
      </CardDescription>
    </Card>
  )
}

export function OwnerOverviewPage(props: OwnerOverviewPageProps) {
  const {
    unavailable,
    monthlyRevenue,
    revenueByMonth,
    membersByMonth,
    facilityDistribution,
    membershipTypes,
    totalActiveMemberships,
    equipmentRooms,
    equipmentStatusCounts,
  } = props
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
      <OwnerSummary {...props} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,2fr)]">
        {unavailable?.revenue ? (
          <Unavailable title="Revenue pace" />
        ) : (
          <PerformanceGaugeCard
            className="[--card-step:0.5]"
            title="Revenue pace"
            score={pace.score}
            scoreLabel="of your best month"
            headline={pace.headline}
            detail={pace.detail}
            linkHref="/revenue"
            linkLabel="See revenue"
          />
        )}
        {unavailable?.revenue ? (
          <Unavailable title="Revenue" />
        ) : (
          <FiveMonthBarChart
            title="Revenue"
            metricLabel="Revenue"
            valueFormat="currency"
            description="last 5 months"
            data={revenueByMonth}
            detailsHref="/revenue"
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {unavailable?.members ? (
          <Unavailable title="New members" />
        ) : (
          <FiveMonthBarChart
            title="New members"
            metricLabel="New members"
            description="last 5 months"
            data={membersByMonth}
            detailsHref="/members"
          />
        )}
        {unavailable?.types ? (
          <Unavailable title="Membership types" />
        ) : (
          <MembershipTypesCard
            memberships={membershipTypes}
            totalActive={totalActiveMemberships}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {unavailable?.distribution ? (
          <Unavailable title="Room usage" />
        ) : (
          <FacilityDistributionCard
            title="Room usage"
            description="Share of active memberships"
            items={facilityDistribution}
            detailsHref="/facility"
          />
        )}
        {unavailable?.equipment ? (
          <Unavailable title="Equipment" />
        ) : (
          <EquipmentOverviewCard
            rooms={equipmentRooms}
            statusCounts={equipmentStatusCounts}
          />
        )}
      </div>
    </PageShell>
  )
}
