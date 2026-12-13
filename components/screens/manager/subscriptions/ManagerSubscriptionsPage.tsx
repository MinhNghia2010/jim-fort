import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import {
  ManagerSubscriptionsTable,
  type ManagerSubscriptionTableRow,
} from "@/components/screens/manager/subscriptions/ManagerSubscriptionsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase/server"
import { getSubscriptionDisplayStatus } from "@/lib/features/shared/subscriptions/detail-utils"

function sortManagerSubscriptionRows(rows: ManagerSubscriptionTableRow[]) {
  return [...rows].sort(
    (first, second) =>
      new Date(second.created_at).getTime() -
      new Date(first.created_at).getTime()
  )
}

export async function ManagerSubscriptionsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id,status,expires_at,final_price,created_at,users:member_id(full_name),membership_packages(name)"
    )
    .order("created_at", { ascending: false })

  const rows = sortManagerSubscriptionRows(
    ((data ?? []) as unknown as ManagerSubscriptionTableRow[]).map((row) => ({
      ...row,
      status: getSubscriptionDisplayStatus(row.status, row.expires_at),
    }))
  )
  const activeCount = rows.filter((row) => row.status === "active").length
  const pendingPaymentCount = rows.filter(
    (row) => row.status === "pending_payment"
  ).length
  const pendingPtSetupCount = rows.filter(
    (row) => row.status === "pending_pt_setup"
  ).length

  return (
    <PageShell
      title="Subscriptions"
      description="Check membership status, final prices, and payment history."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Subscriptions could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : (
        <>
          <MetricStrip
            label="Subscription totals"
            items={[
              { label: "Total subscriptions", value: rows.length },
              { label: "Active", value: activeCount },
              { label: "Awaiting payment", value: pendingPaymentCount },
              { label: "Awaiting PT setup", value: pendingPtSetupCount },
            ]}
          />
          <ManagerSubscriptionsTable rows={rows} />
        </>
      )}
    </PageShell>
  )
}
