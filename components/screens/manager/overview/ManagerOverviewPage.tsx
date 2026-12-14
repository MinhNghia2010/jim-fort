import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import {
  Bars,
  Metric,
  Ring,
  SummaryGrid,
  Trend,
} from "@/components/screens/shared/DashboardSummary"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { currencyFormatter } from "@/lib/owner-overview"

import { ManagerFacilityHealthCard } from "./ManagerFacilityHealthCard"
import { ManagerOverviewCharts } from "./ManagerOverviewCharts"
import { ManagerOverviewInsightCards } from "./ManagerOverviewInsightCards"
import { ManagerRequestQueueCard } from "./ManagerRequestQueueCard"
import { managerOverviewMonthCount } from "@/lib/features/manager/overview/constants"
import { getManagerOverviewData } from "@/lib/features/manager/overview/data"
import {
  countUniqueMembers,
  getActiveStaffCount,
  getEquipmentCounts,
  getMonthBuckets,
  getNewMembersByMonth,
  getRevenueByMonth,
  getStaffRoleCount,
  getTopPackages,
  formatPercent,
} from "@/lib/features/manager/overview/utils"

export async function ManagerOverviewPage() {
  const monthBuckets = getMonthBuckets(managerOverviewMonthCount)
  const currentMonth = monthBuckets[monthBuckets.length - 1]
  const {
    errorMessages,
    subscriptions,
    payments,
    equipments,
    staffs,
    pts,
    facilityCount,
    roomCount,
    unansweredFeedbacks,
  } = await getManagerOverviewData(monthBuckets[0].start, currentMonth.end)
  const paidPayments = payments.filter((payment) => payment.status === "paid")
  const activeSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === "active"
  )
  const pendingRequests = subscriptions.filter(
    (subscription) =>
      subscription.status === "pending_payment" ||
      subscription.status === "pending_pt_setup"
  )
  const activeMembers = countUniqueMembers(activeSubscriptions)
  const memberData = getNewMembersByMonth(subscriptions, monthBuckets)
  const revenueData = getRevenueByMonth(paidPayments, monthBuckets)
  const activeStarts = getNewMembersByMonth(activeSubscriptions, monthBuckets)
  const newMembersThisMonth = memberData.at(-1)?.value ?? 0
  const activeShare = formatPercent(
    activeStarts.at(-1)?.value ?? 0,
    newMembersThisMonth
  )
  const monthlyRevenue = revenueData.at(-1)?.value ?? 0
  const lastRevenue = revenueData.at(-2)?.value ?? 0
  const paymentQueue = pendingRequests.filter(
    (request) => request.status === "pending_payment"
  ).length
  const equipmentIssueCount = equipments.filter(
    (equipment) =>
      equipment.status === "maintenance" || equipment.status === "broken"
  ).length
  const uniquePtCount = new Set(pts.map((pt) => pt.pt_id)).size
  return (
    <PageShell
      title="Overview"
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/facility">Facilities</Link>
          </Button>
          <Button asChild>
            <Link href="/request">
              Review requests
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </Button>
        </>
      }
    >
      {errorMessages.length ? (
        <Alert variant="destructive">
          <AlertTitle>Overview data could not be fully loaded</AlertTitle>
          <AlertDescription>{errorMessages.join("; ")}</AlertDescription>
        </Alert>
      ) : null}

      <SummaryGrid label="Manager summary">
        <Metric
          title="Pending requests"
          value={pendingRequests.length.toLocaleString("en-US")}
          info="Requests waiting for payment (left) or trainer setup (right)."
          caption={pendingRequests.length ? "Awaiting review" : "All caught up"}
          href="/request"
          action="See requests"
        >
          <Bars
            values={[paymentQueue, pendingRequests.length - paymentQueue]}
          />
        </Metric>
        <Metric
          title="Active members"
          value={activeMembers.toLocaleString("en-US")}
          info="Members with a live plan. The line shows how many started a currently active plan each month."
          caption="With a live plan"
          href="/members"
          action="See members"
        >
          <Trend values={activeStarts.map((m) => m.value)} />
        </Metric>
        <Metric
          title="New this month"
          value={newMembersThisMonth.toLocaleString("en-US")}
          info={`${activeShare}% of members who started a plan this month have one of those plans active.`}
          caption="Started a plan"
          href="/subscriptions"
          action="See subscriptions"
        >
          <Ring percent={activeShare} />
        </Metric>
        <Metric
          title="Revenue this month"
          value={currencyFormatter.format(monthlyRevenue)}
          info="Paid memberships by month, with the current month on the right."
          growth={
            lastRevenue
              ? Math.round(
                  ((monthlyRevenue - lastRevenue) * 1000) / lastRevenue
                ) / 10
              : undefined
          }
          caption={lastRevenue ? "vs last month" : "Paid memberships"}
          href="/subscriptions"
          action="See sales"
        >
          <Bars thin values={revenueData.map((m) => m.value)} />
        </Metric>
      </SummaryGrid>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ManagerRequestQueueCard requests={pendingRequests} />
        <ManagerFacilityHealthCard
          activeStaffCount={getActiveStaffCount(staffs, uniquePtCount)}
          equipmentCounts={getEquipmentCounts(equipments)}
          equipmentIssueCount={equipmentIssueCount}
          equipmentTotal={equipments.length}
          facilityCount={facilityCount}
          roomCount={roomCount}
        />
      </div>

      <ManagerOverviewCharts
        memberData={memberData}
        revenueData={revenueData}
      />

      <ManagerOverviewInsightCards
        activeSubscriptionCount={activeSubscriptions.length}
        staffCount={staffs.length}
        staffRoleCount={getStaffRoleCount(staffs, uniquePtCount)}
        topPackages={getTopPackages(activeSubscriptions)}
        unansweredFeedbacks={unansweredFeedbacks}
        uniquePtCount={uniquePtCount}
      />
    </PageShell>
  )
}
