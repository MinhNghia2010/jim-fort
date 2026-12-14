import Link from "next/link"
import {
  ArrowUpRight,
  CircleDollarSign,
  ClipboardList,
  UserPlus,
  Users,
} from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { SummaryCard } from "@/components/SummaryCard"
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
  getSubscriptionStartDate,
  getTopPackages,
  isInRange,
  sumPaymentsInRange,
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
    facilities,
    rooms,
    feedbacks,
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
  const newMembersThisMonth = countUniqueMembers(
    subscriptions.filter((subscription) =>
      isInRange(
        getSubscriptionStartDate(subscription),
        currentMonth.start,
        currentMonth.end
      )
    )
  )
  const monthlyRevenue = sumPaymentsInRange(
    paidPayments,
    currentMonth.start,
    currentMonth.end
  )
  const equipmentIssueCount = equipments.filter(
    (equipment) =>
      equipment.status === "maintenance" || equipment.status === "broken"
  ).length
  const uniquePtCount = new Set(pts.map((pt) => pt.pt_id)).size
  const unansweredFeedbacks = feedbacks.filter(
    (feedback) =>
      feedback.manager_response === null ||
      feedback.status === "open" ||
      feedback.status === "in_review"
  )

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

      <div className="tile-stagger grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Pending requests"
          icon={ClipboardList}
          value={pendingRequests.length.toLocaleString("en-US")}
          description={
            pendingRequests.length ? "Waiting for your review" : "All caught up"
          }
        />
        <SummaryCard
          title="Active members"
          icon={Users}
          value={activeMembers.toLocaleString("en-US")}
          description="With a live plan"
        />
        <SummaryCard
          variant="muted"
          title="New this month"
          icon={UserPlus}
          value={newMembersThisMonth.toLocaleString("en-US")}
          description="Started a plan"
        />
        <SummaryCard
          variant="muted"
          title="Revenue this month"
          icon={CircleDollarSign}
          value={currencyFormatter.format(monthlyRevenue)}
          description="Paid memberships"
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ManagerRequestQueueCard requests={pendingRequests} />
        <ManagerFacilityHealthCard
          activeStaffCount={getActiveStaffCount(staffs, uniquePtCount)}
          equipmentCounts={getEquipmentCounts(equipments)}
          equipmentIssueCount={equipmentIssueCount}
          equipmentTotal={equipments.length}
          facilityCount={facilities.length}
          roomCount={rooms.length}
        />
      </div>

      <ManagerOverviewCharts
        memberData={getNewMembersByMonth(subscriptions, monthBuckets)}
        revenueData={getRevenueByMonth(paidPayments, monthBuckets)}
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
