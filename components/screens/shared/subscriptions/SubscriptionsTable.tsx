"use client"
import { TableToolbar } from "@/components/table/TableToolbar"

import {
  Metric,
  SummaryGrid,
  Ring,
  Bars,
  shareOf,
} from "@/components/screens/shared/OverviewSummary"
import {
  Table,
  TableHeader,
  TableRow,
  TableBody,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { useMemo, useState } from "react"
import Link from "next/link"
import { ChevronRight, ClipboardList } from "lucide-react"

import { cancelPendingSubscriptionFromTable } from "@/app/(main)/member-actions"
import { StatusBadge } from "@/components/StatusBadge"
import { TableRowActions } from "@/components/TableRowActions"
import { ChartSegment } from "@/components/ChartSegment"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import {
  TablePageFooter,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export type SubscriptionStatus =
  | "pending_pt_setup"
  | "pending_payment"
  | "active"
  | "expired"
  | "cancelled"
  | "unknown"

export interface SubscriptionTableRow {
  id: string
  member: string
  plan: string
  facility: string
  status: SubscriptionStatus
  type: "pt" | "access"
  createdAt: string
  amount: number
}

interface SubscriptionsTableProps {
  role: "manager" | "member"
  subscriptions: SubscriptionTableRow[]
}

const statusFilters = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending_payment", label: "Payment due" },
  { value: "pending_pt_setup", label: "PT setup" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
] as const

type StatusFilter = (typeof statusFilters)[number]["value"]

const memberSort = [
  { value: "member_asc", label: "Member A–Z" },
  { value: "member_desc", label: "Member Z–A" },
] as const
const sortOptions = [
  { value: "created_desc", label: "Newest first" },
  { value: "created_asc", label: "Oldest first" },
  { value: "plan_asc", label: "Plan A–Z" },
  { value: "plan_desc", label: "Plan Z–A" },
  { value: "facility_asc", label: "Facility A–Z" },
  { value: "facility_desc", label: "Facility Z–A" },
  { value: "type_access", label: "Access first" },
  { value: "type_pt", label: "PT first" },
  { value: "amount_desc", label: "Highest amount" },
  { value: "amount_asc", label: "Lowest amount" },
] as const

type SubscriptionSort =
  | (typeof memberSort)[number]["value"]
  | (typeof sortOptions)[number]["value"]

const statusLabels: Record<SubscriptionStatus, string> = {
  pending_pt_setup: "Pending PT setup",
  pending_payment: "Pending payment",
  active: "Active",
  expired: "Expired",
  cancelled: "Cancelled",
  unknown: "Unknown",
}

const typeLabels: Record<SubscriptionTableRow["type"], string> = {
  pt: "PT package",
  access: "Access package",
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
})
const appTimeZone = "Asia/Ho_Chi_Minh"

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function compareDate(first: string, second: string) {
  return new Date(first).getTime() - new Date(second).getTime()
}

function matchesStatus(status: SubscriptionStatus, filter: StatusFilter) {
  return filter === "all" || status === filter
}

function sortSubscriptions(
  subscriptions: SubscriptionTableRow[],
  sort: SubscriptionSort
) {
  return [...subscriptions].sort((first, second) => {
    if (sort === "member_asc") return compareText(first.member, second.member)
    if (sort === "member_desc") return compareText(second.member, first.member)
    if (sort === "plan_asc") {
      return compareText(first.plan, second.plan)
    }

    if (sort === "plan_desc") {
      return compareText(second.plan, first.plan)
    }

    if (sort === "facility_asc") {
      return compareText(first.facility, second.facility)
    }

    if (sort === "facility_desc") {
      return compareText(second.facility, first.facility)
    }

    if (sort === "type_access") {
      return compareText(typeLabels[first.type], typeLabels[second.type])
    }

    if (sort === "type_pt") {
      return compareText(typeLabels[second.type], typeLabels[first.type])
    }

    if (sort === "created_asc") {
      return compareDate(first.createdAt, second.createdAt)
    }

    if (sort === "amount_desc") {
      return second.amount - first.amount
    }

    if (sort === "amount_asc") {
      return first.amount - second.amount
    }

    return compareDate(second.createdAt, first.createdAt)
  })
}

function canCancelSubscription(status: SubscriptionStatus) {
  return status === "pending_payment" || status === "pending_pt_setup"
}

export function SubscriptionsTable({
  role,
  subscriptions,
}: SubscriptionsTableProps) {
  const manager = role === "manager"
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [sort, setSort] = useState<SubscriptionSort>("created_desc")
  const [currentPage, setCurrentPage] = useState(1)

  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = useMemo(
    () =>
      getTableMonthFilterOptions(
        subscriptions,
        (subscription) => subscription.createdAt,
        appTimeZone
      ),
    [subscriptions]
  )
  const searchedSubscriptions = subscriptions.filter((subscription) => {
    const searchableText = [
      subscription.member,
      subscription.plan,
      subscription.facility,
      typeLabels[subscription.type],
      statusLabels[subscription.status],
    ]
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(subscription.createdAt, monthFilter, appTimeZone)
    )
  })
  const statusTabs = countByStatus(
    searchedSubscriptions,
    statusFilters,
    (subscription, value) => matchesStatus(subscription.status, value)
  )
  const filteredSubscriptions = searchedSubscriptions.filter((subscription) =>
    matchesStatus(subscription.status, statusFilter)
  )
  const sortedSubscriptions = sortSubscriptions(filteredSubscriptions, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedSubscriptions.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedSubscriptions = sortedSubscriptions.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: StatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    setMonthFilter(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: SubscriptionSort) {
    setSort(value)
    setCurrentPage(1)
  }

  if (!manager && !subscriptions.length) {
    return (
      <Empty className="border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList />
          </EmptyMedia>
          <EmptyTitle>No subscriptions yet</EmptyTitle>
          <EmptyDescription>
            Choose a plan to start your membership.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/memberships">Browse membership plans</Link>
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <>
      <SubscriptionSummary
        subscriptions={subscriptions}
        onSelect={(status) => {
          setSearch("")
          setMonthFilter(ALL_MONTHS_VALUE)
          handleStatusFilterChange(status)
        }}
      />
      <Card
        id="subscription-results"
        className="min-w-0 scroll-mt-24 gap-0 overflow-hidden py-0"
      >
        <CardContent className="px-0">
          <TableToolbar
            title={manager ? "Subscription directory" : "Subscription history"}
            placeholder={
              manager ? "Search members or plans" : "Search plans or facilities"
            }
            noun="subscriptions"
            count={sortedSubscriptions.length}
            search={search}
            onSearchChange={handleSearchChange}
            sort={sort}
            onSortChange={handleSortChange}
            groups={[
              ["", manager ? [...sortOptions, ...memberSort] : sortOptions],
            ]}
            tabs={
              manager ? (
                <StatusTabs
                  label="Filter subscriptions by status"
                  value={statusFilter}
                  options={statusTabs}
                  onValueChange={handleStatusFilterChange}
                />
              ) : (
                <ChartSegment
                  label="Filter subscriptions by status"
                  options={statusTabs.map((tab) => tab.value)}
                  value={statusFilter}
                  optionText={(value) => {
                    const tab = statusTabs.find((tab) => tab.value === value)!
                    return tab.label + " · " + tab.count
                  }}
                  onChange={handleStatusFilterChange}
                />
              )
            }
            actions={
              !manager && (
                <Button asChild variant="outline">
                  <Link href="/memberships">Browse plans</Link>
                </Button>
              )
            }
          >
            <TableMonthFilter
              className="w-full sm:w-full"
              value={monthFilter}
              options={monthFilterOptions}
              onValueChange={handleMonthFilterChange}
              label="Filter subscriptions by created month"
            />
          </TableToolbar>
          {paginatedSubscriptions.length ? (
            <Table scrollLabel="Subscriptions">
              <TableHeader>
                <TableRow>
                  {manager && (
                    <SortableTableHead
                      label="Member"
                      options={memberSort}
                      value={sort}
                      onValueChange={handleSortChange}
                    />
                  )}
                  <SortableTableHead
                    className={manager ? "hidden md:table-cell" : ""}
                    label="Plan"
                    options={sortOptions.filter((o) =>
                      o.value.startsWith("plan_")
                    )}
                    value={sort}
                    onValueChange={handleSortChange}
                  />
                  <TableHead className="hidden md:table-cell">Status</TableHead>
                  <SortableTableHead
                    className="hidden lg:table-cell"
                    label="Created"
                    options={sortOptions.filter((o) =>
                      o.value.startsWith("created_")
                    )}
                    value={sort}
                    onValueChange={handleSortChange}
                  />
                  <SortableTableHead
                    label="Amount"
                    align="end"
                    options={sortOptions.filter((o) =>
                      o.value.startsWith("amount_")
                    )}
                    value={sort}
                    onValueChange={handleSortChange}
                  />
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSubscriptions.map((subscription) => {
                  const href = "/subscriptions/" + subscription.id
                  const badge = (
                    <StatusBadge status={subscription.status} showDot>
                      {statusLabels[subscription.status]}
                    </StatusBadge>
                  )
                  const date = (
                    <time dateTime={subscription.createdAt}>
                      {dateFormatter.format(new Date(subscription.createdAt))}
                    </time>
                  )
                  const primary = manager
                    ? subscription.member || "Member"
                    : subscription.plan
                  const plan = (
                    <Link href={href} className="font-semibold hover:underline">
                      {subscription.plan}
                    </Link>
                  )
                  const details = (
                    <p className="text-xs text-muted-foreground">
                      {subscription.facility} · {typeLabels[subscription.type]}
                    </p>
                  )
                  return (
                    <TableRow key={subscription.id}>
                      <TableCell className="w-full max-w-0 wrap-anywhere whitespace-normal md:w-auto md:max-w-64">
                        <div className="grid justify-items-start gap-1">
                          {manager ? (
                            <>
                              <Link
                                href={href}
                                className="font-semibold hover:underline"
                              >
                                {primary}
                              </Link>
                              <span className="text-xs text-muted-foreground md:hidden">
                                {subscription.plan}
                              </span>
                            </>
                          ) : (
                            <>
                              {plan}
                              {details}
                            </>
                          )}
                          <span className="md:hidden">{badge}</span>
                          <span className="text-xs text-muted-foreground lg:hidden">
                            {date}
                          </span>
                        </div>
                      </TableCell>
                      {manager && (
                        <TableCell className="hidden max-w-60 wrap-anywhere whitespace-normal md:table-cell">
                          {plan}
                          {details}
                        </TableCell>
                      )}
                      <TableCell className="hidden md:table-cell">
                        {badge}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {date}
                      </TableCell>
                      <TableCell className="px-1 text-right font-semibold sm:px-3">
                        {currencyFormatter.format(subscription.amount)}
                      </TableCell>
                      <TableCell className="pl-0 last:pr-2 sm:last:pr-5">
                        {!manager &&
                        canCancelSubscription(subscription.status) ? (
                          <TableRowActions
                            label={`Open actions for ${subscription.plan}`}
                            actions={[
                              {
                                href: `/subscriptions/${subscription.id}`,
                                label: "View subscription",
                              },
                            ]}
                            deleteAction={{
                              action: cancelPendingSubscriptionFromTable,
                              confirmLabel: "Cancel subscription",
                              description: `Cancel ${subscription.plan}? The subscription will stay in your history.`,
                              inputName: "subscriptionId",
                              inputValue: subscription.id,
                              label: "Cancel",
                              successMessage: "Subscription cancelled",
                              title: "Cancel subscription?",
                            }}
                          />
                        ) : (
                          <Link
                            href={href}
                            aria-label={"View subscription for " + primary}
                            className="grid size-8 place-items-center rounded-full hover:bg-muted"
                          >
                            <ChevronRight size={16} />
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClipboardList />
                </EmptyMedia>
                <EmptyTitle>No subscriptions found</EmptyTitle>
                <EmptyDescription>
                  {subscriptions.length
                    ? "Try a different search, status, or month."
                    : "Membership subscriptions will appear here."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          <TablePageFooter
            count={sortedSubscriptions.length}
            activePage={activePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>
    </>
  )
}

const summaryStatuses = [
  {
    value: "pending_payment",
    title: "Awaiting payment",
    info: "Subscriptions waiting for payment.",
    action: "View unpaid",
  },
  {
    value: "pending_pt_setup",
    title: "PT setup",
    info: "Subscriptions waiting for trainer setup.",
    action: "View pending setup",
  },
  {
    value: "expired",
    title: "Expired",
    info: "Subscriptions that have reached their end date.",
    action: "View expired",
  },
] as const

function SubscriptionSummary({
  subscriptions,
  onSelect,
}: {
  subscriptions: SubscriptionTableRow[]
  onSelect: (status: StatusFilter) => void
}) {
  const counts = useMemo(() => {
    const totals: Record<SubscriptionStatus, number> = {
      active: 0,
      pending_payment: 0,
      pending_pt_setup: 0,
      expired: 0,
      cancelled: 0,
      unknown: 0,
    }
    for (const row of subscriptions) totals[row.status]++
    return totals
  }, [subscriptions])
  const total = subscriptions.length
  return (
    <SummaryGrid label="Subscription totals">
      <Metric
        title="Subscriptions"
        value={total}
        caption="All time"
        info="All subscriptions, including expired and cancelled plans. Bars show active, unpaid, PT setup, expired and cancelled counts."
        href="#subscription-results"
        onAction={() => onSelect("all")}
        action="View all"
      >
        <Bars
          values={[
            counts.active,
            counts.pending_payment,
            counts.pending_pt_setup,
            counts.expired,
            counts.cancelled,
          ]}
        />
      </Metric>
      {summaryStatuses.map(({ value, title, action, info }) => (
        <Metric
          key={value}
          title={title}
          value={counts[value]}
          caption="Of all subscriptions"
          info={info}
          action={action}
          href="#subscription-results"
          onAction={() => onSelect(value)}
        >
          <Ring percent={shareOf(counts[value], total)} />
        </Metric>
      ))}
    </SummaryGrid>
  )
}
