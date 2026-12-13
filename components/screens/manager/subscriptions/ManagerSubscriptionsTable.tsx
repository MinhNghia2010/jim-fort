"use client"

import { useState } from "react"
import { ClipboardList } from "lucide-react"

import { ManagerMembershipRecordRow } from "@/components/screens/manager/ManagerMembershipRecordRow"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { formatSubscriptionMoney } from "@/lib/features/shared/subscriptions/detail-utils"

export type ManagerSubscriptionTableRow = {
  id: string
  status: string
  expires_at: string | null
  final_price: number | string
  created_at: string
  users: { full_name: string | null } | null
  membership_packages: { name: string | null } | null
}

type ManagerSubscriptionsTableProps = {
  rows: ManagerSubscriptionTableRow[]
}

const appTimeZone = "Asia/Ho_Chi_Minh"

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: appTimeZone,
})

const month = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: appTimeZone,
})

export function ManagerSubscriptionsTable({
  rows,
}: ManagerSubscriptionsTableProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const monthFilterOptions = getTableMonthFilterOptions(
    rows,
    (row) => row.created_at,
    appTimeZone
  )
  const filteredRows = rows.filter((row) =>
    matchesTableMonthFilter(row.created_at, monthFilter, appTimeZone)
  )
  const subscriptionsByMonth = new Map<string, ManagerSubscriptionTableRow[]>()

  for (const row of filteredRows) {
    const label = month.format(new Date(row.created_at))
    const subscriptions = subscriptionsByMonth.get(label)

    if (subscriptions) {
      subscriptions.push(row)
    } else {
      subscriptionsByMonth.set(label, [row])
    }
  }

  return (
    <Card className="@container min-w-0 gap-0 py-0">
      <CardHeader className="border-b py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle role="heading" aria-level={2}>
              Subscription directory
            </CardTitle>
            <CardDescription className="mt-1" aria-live="polite">
              {filteredRows.length} of {rows.length} subscriptions
            </CardDescription>
          </div>
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={setMonthFilter}
            label="Filter subscriptions by created month"
          />
        </div>
      </CardHeader>
      <CardContent className="divide-y px-0">
        {filteredRows.length ? (
          Array.from(subscriptionsByMonth, ([monthLabel, subscriptions]) => (
            <div key={monthLabel}>
              <h3 className="border-b bg-muted/40 px-4 py-2 text-sm font-medium text-muted-foreground sm:px-6">
                {monthLabel}
              </h3>
              <ul role="list" className="divide-y">
                {subscriptions.map((subscription) => (
                  <ManagerMembershipRecordRow
                    key={subscription.id}
                    memberName={subscription.users?.full_name ?? "Member"}
                    planName={
                      subscription.membership_packages?.name ?? "Membership"
                    }
                    status={subscription.status}
                    createdAt={subscription.created_at}
                    createdLabel={date.format(
                      new Date(subscription.created_at)
                    )}
                    amount={formatSubscriptionMoney(subscription.final_price)}
                    href={`/subscriptions/${subscription.id}`}
                    actionLabel="View subscription"
                  />
                ))}
              </ul>
            </div>
          ))
        ) : (
          <Empty className="min-h-44">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardList />
              </EmptyMedia>
              <EmptyTitle>No subscriptions found</EmptyTitle>
              <EmptyDescription>
                {rows.length
                  ? "Choose a different month to view subscriptions."
                  : "Membership subscription records will appear here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}
