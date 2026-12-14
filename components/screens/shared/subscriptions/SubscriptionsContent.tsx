import { PageShell } from "@/components/PageShell"
import { ActiveCount } from "@/components/screens/owner/Catalog"
import {
  SubscriptionsTable,
  type SubscriptionStatus,
  type SubscriptionTableRow,
} from "./SubscriptionsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getSubscriptionDisplayStatus } from "@/lib/features/shared/subscriptions/detail-utils"

export type SubscriptionRow = {
  users?: { full_name: string | null } | null
  id: string
  status: string
  expires_at: string | null
  final_price: number | string
  has_pt_snapshot: boolean
  created_at: string
  membership_packages: { name: string | null } | null
  gym_facilities: { name: string | null } | null
}

const knownStatuses: readonly SubscriptionStatus[] = [
  "pending_pt_setup",
  "pending_payment",
  "active",
  "expired",
  "cancelled",
]

function toSubscriptionStatus(
  status: string,
  expiresAt: string | null
): SubscriptionStatus {
  const displayStatus = getSubscriptionDisplayStatus(status, expiresAt)

  return knownStatuses.includes(displayStatus as SubscriptionStatus)
    ? (displayStatus as SubscriptionStatus)
    : "unknown"
}

function toTableRow(subscription: SubscriptionRow): SubscriptionTableRow {
  return {
    member: subscription.users?.full_name ?? "",
    id: subscription.id,
    plan: subscription.membership_packages?.name ?? "Membership",
    facility: subscription.gym_facilities?.name ?? "Jim Fort",
    status: toSubscriptionStatus(subscription.status, subscription.expires_at),
    type: subscription.has_pt_snapshot ? "pt" : "access",
    createdAt: subscription.created_at,
    amount: Number(subscription.final_price) || 0,
  }
}

export function SubscriptionsContent({
  subscriptions,
  error,
  role,
}: {
  subscriptions: SubscriptionRow[]
  error?: string
  role: "manager" | "member"
}) {
  const rows = subscriptions.map(toTableRow)
  const activeCount =
    role === "manager" && !error ? (
      <ActiveCount
        count={rows.filter((row) => row.status === "active").length}
      />
    ) : null
  return (
    <PageShell title="Subscriptions" actions={activeCount}>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Subscriptions could not be loaded</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : (
        <SubscriptionsTable subscriptions={rows} role={role} />
      )}
    </PageShell>
  )
}
