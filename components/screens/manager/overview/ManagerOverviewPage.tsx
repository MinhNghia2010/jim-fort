import Link from "next/link"
import {
  ArrowRight,
  CircleDollarSign,
  ClipboardList,
  UserPlus,
  Users,
} from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { SummaryCard } from "@/components/SummaryCard"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { ManagerFacilityHealthCard } from "./ManagerFacilityHealthCard"
import { ManagerOverviewCharts } from "./ManagerOverviewCharts"
import { ManagerOverviewInsightCards } from "./ManagerOverviewInsightCards"
import { ManagerRequestQueueCard } from "./ManagerRequestQueueCard"
import { managerOverviewMonthCount } from "@/lib/features/manager/overview/constants"
import { getManagerOverviewData } from "@/lib/features/manager/overview/data"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { formatToday, getGreeting, pluralize } from "@/lib/greeting"
import { currencyFormatter } from "@/lib/owner-overview"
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
  const [
    {
      errorMessages,
      subscriptions,
      payments,
      equipments,
      staffs,
      pts,
      facilities,
      rooms,
      feedbacks,
    },
    user,
  ] = await Promise.all([getManagerOverviewData(), getAuthenticatedUser()])
  const monthBuckets = getMonthBuckets(managerOverviewMonthCount)
  const currentMonth = monthBuckets[monthBuckets.length - 1]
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
      variant="hero"
      eyebrow={formatToday()}
      title={getGreeting(user.fullName)}
      description={
        pendingRequests.length
          ? `${pluralize(pendingRequests.length, "request")} waiting for your review.`
          : "No requests waiting. You're all caught up."
      }
      actions={
        <Button asChild size="lg">
          <Link href="/request">
            Review requests
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      {errorMessages.length ? (
        <Alert variant="destructive">
          <AlertTitle>Overview data could not be fully loaded</AlertTitle>
          <AlertDescription>{errorMessages.join("; ")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="motion-stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Pending requests"
          description="Payment or PT setup"
          icon={ClipboardList}
          value={pendingRequests.length}
        />
        <SummaryCard
          title="Active members"
          description="With a live plan"
          icon={Users}
          value={activeMembers}
        />
        <SummaryCard
          title="New this month"
          description="Members who joined"
          icon={UserPlus}
          value={newMembersThisMonth}
        />
        <SummaryCard
          title="Revenue this month"
          description="Paid memberships"
          icon={CircleDollarSign}
          value={currencyFormatter.format(monthlyRevenue)}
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
