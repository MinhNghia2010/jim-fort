"use client"

import Link from "next/link"
import { useState } from "react"
import { ChevronRight, ClipboardList } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export type PtAssignmentRequest = {
  id: string
  subscription_id: string
  status: string
  schedule_starts_on: string | null
  schedule_note: string | null
  assigned_at: string
  membership_subscriptions: {
    id: string
    status: string
    users: { full_name: string | null; phone: string | null } | null
    membership_packages: { name: string | null } | null
  } | null
}

interface PtRequestsListProps {
  assignments: readonly PtAssignmentRequest[]
}

const appTimeZone = "Asia/Ho_Chi_Minh"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: appTimeZone,
})

export function PtRequestsList({ assignments }: PtRequestsListProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const monthFilterOptions = getTableMonthFilterOptions(
    assignments,
    (assignment) => assignment.schedule_starts_on,
    appTimeZone
  )
  const filteredAssignments = assignments.filter((assignment) =>
    matchesTableMonthFilter(
      assignment.schedule_starts_on,
      monthFilter,
      appTimeZone
    )
  )

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <p role="status" className="text-sm text-muted-foreground">
          {filteredAssignments.length}{" "}
          {filteredAssignments.length === 1 ? "request" : "requests"}
        </p>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <span className="shrink-0 text-sm font-medium">Start month</span>
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={setMonthFilter}
            label="Filter PT requests by start month"
            className="min-w-0"
          />
        </div>
      </div>

      {filteredAssignments.length ? (
        <ul role="list" className="divide-y">
          {filteredAssignments.map((assignment) => {
            const subscription = assignment.membership_subscriptions
            const memberName = subscription?.users?.full_name ?? "Member"
            const startDate = assignment.schedule_starts_on

            return (
              <li
                key={assignment.id}
                className="grid items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]"
              >
                <div className="min-w-0">
                  <h2 className="font-semibold wrap-break-word">
                    {memberName}
                  </h2>
                  <p className="mt-0.5 text-sm wrap-break-word text-muted-foreground">
                    {subscription?.users?.phone ?? "No phone number"}
                  </p>
                </div>

                <dl className="flex flex-wrap items-start gap-x-5 gap-y-3 lg:col-start-1 xl:col-start-auto">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Package</dt>
                    <dd className="mt-1 wrap-break-word">
                      {subscription?.membership_packages?.name ?? "Membership"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Status</dt>
                    <dd className="mt-1">
                      <StatusBadge status={assignment.status} showDot>
                        {assignment.status === "pending_member_decision"
                          ? "Awaiting member"
                          : undefined}
                      </StatusBadge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Proposed start
                    </dt>
                    <dd className="mt-1">
                      {startDate ? (
                        <time dateTime={startDate}>
                          {dateFormatter.format(new Date(startDate))}
                        </time>
                      ) : (
                        "Not recorded"
                      )}
                    </dd>
                  </div>
                </dl>

                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="justify-self-start lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-auto"
                >
                  <Link
                    href={`/request/${assignment.subscription_id}`}
                    aria-label={`View request for ${memberName}`}
                  >
                    View request
                    <ChevronRight data-icon="inline-end" />
                  </Link>
                </Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty className="min-h-48">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle>No requests this month</EmptyTitle>
            <EmptyDescription>
              Choose another start month to view assignment requests.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </>
  )
}
