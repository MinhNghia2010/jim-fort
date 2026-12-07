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

export type ManagerRequestTableRow = {
  id: string
  status: string
  has_pt_snapshot: boolean
  created_at: string
  users: { full_name: string | null } | null
  membership_packages: { name: string | null } | null
}

interface ManagerRequestsTableProps {
  requests: readonly ManagerRequestTableRow[]
}

const appTimeZone = "Asia/Ho_Chi_Minh"

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: appTimeZone,
})

export function ManagerRequestsTable({ requests }: ManagerRequestsTableProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const monthFilterOptions = getTableMonthFilterOptions(
    requests,
    (request) => request.created_at,
    appTimeZone
  )
  const filteredRequests = requests.filter((request) =>
    matchesTableMonthFilter(request.created_at, monthFilter, appTimeZone)
  )

  return (
    <Card className="@container min-w-0 gap-0 py-0">
      <CardHeader className="border-b py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle role="heading" aria-level={2}>
              Request queue
            </CardTitle>
            <CardDescription className="mt-1" aria-live="polite">
              {filteredRequests.length} of {requests.length} pending
            </CardDescription>
          </div>
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={setMonthFilter}
            label="Filter requests by created month"
          />
        </div>
      </CardHeader>
      <CardContent className="px-0">
        {filteredRequests.length ? (
          <ul role="list" className="divide-y">
            {filteredRequests.map((request) => (
              <ManagerMembershipRecordRow
                key={request.id}
                memberName={request.users?.full_name ?? "Member"}
                planName={request.membership_packages?.name ?? "Membership"}
                status={request.status}
                createdAt={request.created_at}
                createdLabel={date.format(new Date(request.created_at))}
                href={`/request/${request.id}`}
                actionLabel="Review"
              />
            ))}
          </ul>
        ) : (
          <Empty className="min-h-44">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardList />
              </EmptyMedia>
              <EmptyTitle>No pending requests</EmptyTitle>
              <EmptyDescription>
                {requests.length
                  ? "Choose a different month to view pending requests."
                  : "New PT setup and payment requests will appear here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}
