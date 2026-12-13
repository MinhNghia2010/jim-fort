import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import {
  MemberSubscriptionsTable,
  type MemberSubscriptionStatus,
  type MemberSubscriptionTableRow,
} from "@/components/screens/member/subscriptions/MemberSubscriptionsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase/server"
import { getSubscriptionDisplayStatus } from "@/lib/features/shared/subscriptions/detail-utils"

type SubscriptionRow = {
  id: string
  status: string
  expires_at: string | null
  final_price: number | string
  has_pt_snapshot: boolean
  created_at: string
  membership_packages: { name: string | null } | null
  gym_facilities: { name: string | null } | null
}

const knownStatuses: readonly MemberSubscriptionStatus[] = [
  "pending_pt_setup",
  "pending_payment",
  "active",
  "expired",
  "cancelled",
]

function toSubscriptionStatus(
  status: string,
  expiresAt: string | null
): MemberSubscriptionStatus {
  const displayStatus = getSubscriptionDisplayStatus(status, expiresAt)

  return knownStatuses.includes(displayStatus as MemberSubscriptionStatus)
    ? (displayStatus as MemberSubscriptionStatus)
    : "unknown"
}

function toTableRow(subscription: SubscriptionRow): MemberSubscriptionTableRow {
  return {
    id: subscription.id,
    plan: subscription.membership_packages?.name ?? "Membership",
    facility: subscription.gym_facilities?.name ?? "Jim Fort",
    status: toSubscriptionStatus(subscription.status, subscription.expires_at),
    type: subscription.has_pt_snapshot ? "pt" : "access",
    createdAt: subscription.created_at,
    amount: Number(subscription.final_price) || 0,
  }
}

export async function MemberSubscriptionsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id,status,expires_at,final_price,has_pt_snapshot,created_at,membership_packages(name),gym_facilities(name)"
    )
    .order("created_at", { ascending: false })

  const subscriptions = (data ?? []) as unknown as SubscriptionRow[]
  const rows = subscriptions.map(toTableRow)

  return (
    <PageShell
      title="Subscriptions"
      description="Check your memberships and pick up where you left off with setup or payment."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Subscriptions could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {rows.length > 0 ? (
        <MetricStrip
          label="Subscription status"
          items={[
            {
              label: "Active",
              value: rows.filter((row) => row.status === "active").length,
            },
            {
              label: "Trainer setup",
              value: rows.filter((row) => row.status === "pending_pt_setup")
                .length,
            },
            {
              label: "Awaiting payment",
              value: rows.filter((row) => row.status === "pending_payment")
                .length,
            },
          ]}
        />
      ) : null}

      <MemberSubscriptionsTable subscriptions={rows} />
    </PageShell>
  )
}
