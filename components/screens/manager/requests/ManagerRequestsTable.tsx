import { RecordsTable } from "@/components/table/RecordsTable"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"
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
  return (
    <RecordsTable
      title="Request queue"
      noun="requests"
      initialSort="created_desc"
      monthLabel="Filter requests by created month"
      emptyMessage="No pending requests. New PT setup and payment requests will appear here."
      columns={[
        { key: "member", label: "Member" },
        { key: "plan", label: "Plan" },
        { key: "status", label: "Status" },
        { key: "created", label: "Created" },
      ]}
      summary={[
        {
          label: "Requests",
          tag: "all",
          caption: "Pending requests",
          action: "View all",
        },
        {
          label: "Awaiting payment",
          tag: "pending_payment",
          caption: "Payment required",
          action: "View unpaid",
        },
        {
          label: "PT setup",
          tag: "pending_pt_setup",
          caption: "Trainer setup required",
          action: "View setup",
        },
        {
          label: "PT packages",
          tag: "pt",
          caption: "Plans with training",
          action: "View PT plans",
        },
      ]}
      rows={requests.map((r) => ({
        id: r.id,
        href: "/request/" + r.id,
        date: r.created_at,
        tags: r.has_pt_snapshot ? [r.status, "pt"] : [r.status],
        fields: {
          member: { text: r.users?.full_name ?? "Member" },
          plan: { text: r.membership_packages?.name ?? "Membership" },
          status: { text: formatSubscriptionLabel(r.status), status: r.status },
          created: {
            text: date.format(new Date(r.created_at)),
            sort: Date.parse(r.created_at),
          },
        },
      }))}
    />
  )
}
