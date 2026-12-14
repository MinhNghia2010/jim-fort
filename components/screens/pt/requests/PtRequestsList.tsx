import { RecordsTable } from "@/components/table/RecordsTable"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"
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
  return (
    <RecordsTable
      title="Assignments"
      noun="requests"
      initialSort="assigned_desc"
      monthLabel="Filter PT requests by start month"
      columns={[
        { key: "member", label: "Member" },
        { key: "plan", label: "Package" },
        { key: "status", label: "Status" },
        { key: "start", label: "Proposed start" },
        { key: "assigned", label: "Assigned" },
      ]}
      summary={[
        {
          label: "Requests",
          tag: "all",
          caption: "All assignments",
          action: "View all",
        },
        {
          label: "Awaiting member",
          tag: "pending_member_decision",
          caption: "Decision pending",
          action: "View pending",
        },
        {
          label: "Accepted",
          tag: "accepted",
          caption: "Confirmed by member",
          action: "View accepted",
        },
        {
          label: "Closed",
          tag: "closed",
          caption: "Rejected or cancelled",
          action: "View closed",
        },
      ]}
      rows={assignments.map((a) => {
        const sub = a.membership_subscriptions
        return {
          id: a.id,
          href: "/request/" + a.subscription_id,
          date: a.schedule_starts_on,
          tags: [
            ["accepted", "pending_member_decision"].includes(a.status)
              ? a.status
              : "closed",
          ],
          fields: {
            member: {
              text: sub?.users?.full_name ?? "Member",
              detail: sub?.users?.phone ?? "No phone number",
            },
            plan: { text: sub?.membership_packages?.name ?? "Membership" },
            status: {
              text:
                a.status === "pending_member_decision"
                  ? "Awaiting member"
                  : formatSubscriptionLabel(a.status),
              status: a.status,
            },
            start: {
              text: a.schedule_starts_on
                ? dateFormatter.format(new Date(a.schedule_starts_on))
                : "Not recorded",
              sort: a.schedule_starts_on,
            },
            assigned: {
              text: dateFormatter.format(new Date(a.assigned_at)),
              sort: Date.parse(a.assigned_at),
            },
          },
        }
      })}
    />
  )
}
