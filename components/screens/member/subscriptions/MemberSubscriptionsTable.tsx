"use client"

import { useState } from "react"
import Link from "next/link"
import { ClipboardList, Search } from "lucide-react"

import { cancelPendingSubscriptionFromTable } from "@/app/(main)/member-actions"
import { StatusBadge } from "@/components/StatusBadge"
import { TableRowActions } from "@/components/TableRowActions"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import {
  TablePagination,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export type MemberSubscriptionStatus =
  | "pending_pt_setup"
  | "pending_payment"
  | "active"
  | "expired"
  | "cancelled"
  | "unknown"

export interface MemberSubscriptionTableRow {
  id: string
  plan: string
  facility: string
  status: MemberSubscriptionStatus
  type: "pt" | "access"
  createdAt: string
  amount: number
}

interface MemberSubscriptionsTableProps {
  subscriptions: MemberSubscriptionTableRow[]
}

const statusFilters = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
] as const

type StatusFilter = (typeof statusFilters)[number]["value"]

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

type SubscriptionSort = (typeof sortOptions)[number]["value"]

const statusLabels: Record<MemberSubscriptionStatus, string> = {
  pending_pt_setup: "Pending PT setup",
  pending_payment: "Pending payment",
  active: "Active",
  expired: "Expired",
  cancelled: "Cancelled",
  unknown: "Unknown",
}

const typeLabels: Record<MemberSubscriptionTableRow["type"], string> = {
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

function matchesStatus(status: MemberSubscriptionStatus, filter: StatusFilter) {
  if (filter === "all") {
    return true
  }

  if (filter === "pending") {
    return status === "pending_payment" || status === "pending_pt_setup"
  }

  return status === filter
}

function sortSubscriptions(
  subscriptions: MemberSubscriptionTableRow[],
  sort: SubscriptionSort
) {
  return [...subscriptions].sort((first, second) => {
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

function canCancelSubscription(status: MemberSubscriptionStatus) {
  return status === "pending_payment" || status === "pending_pt_setup"
}

export function MemberSubscriptionsTable({
  subscriptions,
}: MemberSubscriptionsTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [sort, setSort] = useState<SubscriptionSort>("created_desc")
  const [currentPage, setCurrentPage] = useState(1)

  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    subscriptions,
    (subscription) => subscription.createdAt,
    appTimeZone
  )
  const filteredSubscriptions = subscriptions.filter((subscription) => {
    const searchableText = [
      subscription.plan,
      subscription.facility,
      typeLabels[subscription.type],
      statusLabels[subscription.status],
    ]
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(
        subscription.createdAt,
        monthFilter,
        appTimeZone
      ) &&
      matchesStatus(subscription.status, statusFilter)
    )
  })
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
  const visibleStart = paginatedSubscriptions.length ? startIndex + 1 : 0
  const visibleEnd = Math.min(
    startIndex + TABLE_ROWS_PER_PAGE,
    sortedSubscriptions.length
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

  if (!subscriptions.length) {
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
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3.5">
        <h2 className="font-heading text-lg font-semibold">
          Subscription history
        </h2>
        <Button asChild variant="link" className="px-0">
          <Link href="/memberships">Browse plans</Link>
        </Button>
      </CardHeader>
      <CardContent className="px-0">
        <div className="grid grid-cols-2 gap-2 border-y px-4 py-3 sm:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <InputGroup className="col-span-full h-9 xl:col-span-1">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search subscriptions"
              aria-label="Search subscriptions"
            />
          </InputGroup>
          <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
            <SelectTrigger
              className="h-9 w-full"
              aria-label="Filter by subscription status"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusFilters.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <TableMonthFilter
            className="w-full sm:w-full"
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={handleMonthFilterChange}
            label="Filter subscriptions by created month"
          />
          <Select value={sort} onValueChange={handleSortChange}>
            <SelectTrigger
              className="col-span-full h-9 w-full sm:col-span-1"
              aria-label="Sort subscriptions"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {paginatedSubscriptions.length ? (
          <ul className="divide-y divide-border">
            {paginatedSubscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 lg:grid-cols-[minmax(0,1fr)_9rem_7rem_5.5rem_auto]"
              >
                <div className="row-start-1 min-w-0 lg:row-start-auto">
                  <Link
                    href={`/subscriptions/${subscription.id}`}
                    className="font-semibold wrap-break-word hover:underline"
                  >
                    {subscription.plan}
                  </Link>
                  <p className="text-xs wrap-break-word text-muted-foreground">
                    {subscription.facility} · {typeLabels[subscription.type]}
                  </p>
                </div>
                <div className="col-start-1 row-start-2 lg:col-start-auto lg:row-start-auto">
                  <StatusBadge status={subscription.status} showDot>
                    {statusLabels[subscription.status]}
                  </StatusBadge>
                </div>
                <p className="col-start-1 row-start-3 text-xs text-muted-foreground lg:col-start-auto lg:row-start-auto">
                  Created{" "}
                  <time dateTime={subscription.createdAt}>
                    {dateFormatter.format(new Date(subscription.createdAt))}
                  </time>
                </p>
                <p className="col-start-2 row-start-1 text-right font-semibold tabular-nums lg:col-start-auto lg:row-start-auto">
                  <span className="sr-only">Amount </span>
                  {currencyFormatter.format(subscription.amount)}
                </p>
                <div className="col-start-2 row-span-2 row-start-2 justify-self-end lg:col-start-auto lg:row-span-1 lg:row-start-auto">
                  {canCancelSubscription(subscription.status) ? (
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
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardList />
              </EmptyMedia>
              <EmptyTitle>No subscriptions found</EmptyTitle>
              <EmptyDescription>
                Try a different search, status, or month.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span aria-live="polite" aria-atomic="true">
            {paginatedSubscriptions.length
              ? `Showing ${visibleStart}–${visibleEnd} of ${sortedSubscriptions.length} subscriptions`
              : "0 subscriptions"}
          </span>
          <TablePagination
            activePage={activePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </CardContent>
    </Card>
  )
}
