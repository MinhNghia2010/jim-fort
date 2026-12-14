"use client"

import { useMemo, useState } from "react"

import { MembershipPackageForm } from "./form/MembershipPackageForm"
import { ActiveCount } from "../Catalog"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { PageShell } from "@/components/PageShell"
import { OwnerMembershipsTable } from "@/components/screens/owner/memberships/OwnerMembershipsTable"
import type {
  MembershipMonthSummary,
  MembershipPlanView,
  OwnerMembershipsPageProps,
} from "@/components/screens/owner/memberships/OwnerMembershipsPage"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  getTableMonthKey,
  type TableMonthFilterOption,
} from "@/components/TableMonthFilter"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const ALL_FACILITIES_VALUE = "all"

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

function getPlansForMonth(
  plans: readonly MembershipPlanView[],
  monthFilter: string
) {
  if (monthFilter === ALL_MONTHS_VALUE) {
    return plans
  }

  return plans.map((plan) => {
    const stats = plan.monthlyStats.find(
      (monthStats) => monthStats.monthKey === monthFilter
    )

    return {
      ...plan,
      activeMembers: stats?.activeMembers ?? 0,
      revenueLabel: currencyFormatter.format(stats?.revenue ?? 0),
    }
  })
}

function getMonthFilterOptions(
  monthlySummaries: readonly MembershipMonthSummary[]
): TableMonthFilterOption[] {
  return [
    { value: ALL_MONTHS_VALUE, label: "All months" },
    ...monthlySummaries.map((summary) => ({
      value: summary.monthKey,
      label: summary.monthLabel,
    })),
  ]
}

function filterPlansByFacility(
  plans: readonly MembershipPlanView[],
  facilityFilter: string
) {
  if (facilityFilter === ALL_FACILITIES_VALUE) {
    return plans
  }

  return plans.filter((plan) => plan.facilityId === facilityFilter)
}

export function OwnerMembershipsClientContent({
  editor,
  facilityLabel,
  facilityFilterOptions,
  plans,
  monthlySummaries,
  activeMembers,
  ptMembers,
  nonPtMembers,
  activeMembersDetail,
  revenueThisMonth,
  revenueDetail,
  errorMessage,
  canManage = true,
}: OwnerMembershipsPageProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [facilityFilter, setFacilityFilter] = useState(ALL_FACILITIES_VALUE)
  const hasMultipleFacilities = facilityFilterOptions.length > 2
  const facilityFilteredPlans = useMemo(
    () => filterPlansByFacility(plans, facilityFilter),
    [plans, facilityFilter]
  )
  const selectedSummary = monthlySummaries.find(
    (summary) => summary.monthKey === monthFilter
  )
  const isAllMonths = monthFilter === ALL_MONTHS_VALUE
  const isAllFacilities = facilityFilter === ALL_FACILITIES_VALUE
  const monthFilterOptions = useMemo(
    () => getMonthFilterOptions(monthlySummaries),
    [monthlySummaries]
  )
  const displayedPlans = useMemo(
    () => getPlansForMonth(facilityFilteredPlans, monthFilter),
    [facilityFilteredPlans, monthFilter]
  )

  const statsMonth =
    selectedSummary?.monthKey ??
    getTableMonthKey(new Date().toISOString(), "Asia/Ho_Chi_Minh") ??
    new Date().toISOString().slice(0, 7)
  const monthLabel = getTableMonthFilterLabel(statsMonth, "This month")
  const summary = monthlySummaries.find((item) => item.monthKey === statsMonth)
  const facilityStats = displayedPlans.map((plan) =>
    plan.monthlyStats.find((stat) => stat.monthKey === statsMonth)
  )
  const count = (pt?: boolean) =>
    displayedPlans.reduce(
      (total, plan) =>
        total +
        (pt === undefined || plan.hasPt === pt ? plan.activeMembers : 0),
      0
    )
  const active = isAllFacilities
    ? (selectedSummary?.activeMembers ?? activeMembers)
    : count()
  const pt = isAllFacilities
    ? (selectedSummary?.ptMembers ?? ptMembers)
    : count(true)
  const access = isAllFacilities
    ? (selectedSummary?.nonPtMembers ?? nonPtMembers)
    : count(false)
  const payments = isAllFacilities
    ? summary?.paymentCount
    : facilityStats.reduce(
        (total, stat) => total + (stat?.paymentCount ?? 0),
        0
      )
  const scope =
    facilityFilterOptions.find((option) => option.value === facilityFilter)
      ?.label ?? facilityLabel
  // Use consecutive calendar months even when there were no payments.
  const [year, month] = statsMonth.split("-").map(Number)
  const revenueHistory = [2, 1, 0].map((offset) => {
    const key = new Date(Date.UTC(year, month - 1 - offset, 1))
      .toISOString()
      .slice(0, 7)
    if (isAllFacilities)
      return monthlySummaries.find((row) => row.monthKey === key)?.revenue ?? 0
    return facilityFilteredPlans.reduce(
      (sum, plan) =>
        sum +
        (plan.monthlyStats.find((row) => row.monthKey === key)?.revenue ?? 0),
      0
    )
  })
  const [, previous, current] = revenueHistory
  const growth =
    previous > 0
      ? Math.round(((current - previous) * 1000) / previous) / 10
      : undefined
  const paymentDetail =
    payments === undefined
      ? revenueDetail
      : `${payments} ${payments === 1 ? "payment" : "payments"} in ${monthLabel}`
  const enrollmentCounts = displayedPlans
    .map((plan) => plan.activeMembers)
    .sort((a, b) => a - b)
    .slice(-10)
  const activationLabel = (n: number) =>
    `${n} ${n === 1 ? "activation" : "activations"} in ${monthLabel}`
  const available = displayedPlans.filter(
    (plan) => plan.status === "active"
  ).length

  return (
    <PageShell title="Plans" actions={<ActiveCount count={available} />}>
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Membership data could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <OwnerMembershipsTable
        renderSummary={(show) => (
          <SummaryGrid label="Membership summary">
            <Metric
              title={isAllMonths ? "Revenue this month" : "Paid revenue"}
              value={
                isAllFacilities && isAllMonths
                  ? revenueThisMonth
                  : currencyFormatter.format(current)
              }
              info={`${paymentDetail}. Bars show the three months ending in ${monthLabel}.`}
              caption={growth === undefined ? paymentDetail : "vs last month"}
              growth={growth}
              href="/revenue"
              action="See revenue"
            >
              <Bars values={revenueHistory} />
            </Metric>
            <Metric
              title={isAllFacilities ? "Active members" : "Active enrollments"}
              value={active.toLocaleString("en-US")}
              caption={
                !isAllFacilities
                  ? scope
                  : isAllMonths
                    ? activeMembersDetail
                    : `Active in ${monthLabel}`
              }
              info="Bars compare active enrollments across the ten most popular plans in this selection."
              href="#membership-results"
              action="See top plans"
              onAction={() => show("All")}
            >
              <Bars
                thin={enrollmentCounts.length > 4}
                values={enrollmentCounts}
              />
            </Metric>
            <Metric
              title={isAllFacilities ? "Non-PT members" : "Gym enrollments"}
              value={access.toLocaleString("en-US")}
              caption={
                isAllFacilities && summary
                  ? activationLabel(summary.nonPtActivations)
                  : "Gym access without PT"
              }
              info="Share of the active group with a gym access plan without personal training."
              href="#membership-results"
              action="See gym plans"
              onAction={() => show("Gym access")}
            >
              <Ring percent={shareOf(access, active)} />
            </Metric>
            <Metric
              title={isAllFacilities ? "PT members" : "PT enrollments"}
              value={pt.toLocaleString("en-US")}
              caption={
                isAllFacilities && summary
                  ? activationLabel(summary.ptActivations)
                  : "Personal training included"
              }
              info="Share of the active group with a personal training plan."
              href="#membership-results"
              action="See PT plans"
              onAction={() => show("Personal training")}
            >
              <Ring percent={shareOf(pt, active)} />
            </Metric>
          </SummaryGrid>
        )}
        plans={displayedPlans}
        canManage={canManage && !!editor}
        monthFilter={monthFilter}
        monthFilterOptions={monthFilterOptions}
        onMonthFilterChange={setMonthFilter}
        facilityFilter={facilityFilter}
        facilityFilterOptions={facilityFilterOptions}
        onFacilityFilterChange={setFacilityFilter}
        showFacilityColumn={hasMultipleFacilities}
      />
      {canManage && editor && (
        <MembershipPackageForm
          data={editor}
          plans={plans}
          facilityFilter={facilityFilter}
        />
      )}
    </PageShell>
  )
}
