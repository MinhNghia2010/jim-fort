import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import {
  ManagerRequestsTable,
  type ManagerRequestTableRow,
} from "@/components/screens/manager/requests/ManagerRequestsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase/server"

export async function ManagerRequestsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id,status,has_pt_snapshot,created_at,users:member_id(full_name),membership_packages(name)"
    )
    .in("status", ["pending_pt_setup", "pending_payment"])
    .order("created_at", { ascending: false })

  const requests = (data ?? []) as unknown as ManagerRequestTableRow[]
  const pendingPtSetup = requests.filter(
    (request) => request.status === "pending_pt_setup"
  ).length

  return (
    <PageShell
      title="Requests"
      description="Review subscriptions waiting for payment or a trainer assignment."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Requests could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : (
        <>
          <MetricStrip
            label="Pending requests by type"
            items={[
              { label: "Awaiting PT setup", value: pendingPtSetup },
              {
                label: "Awaiting payment",
                value: requests.length - pendingPtSetup,
              },
            ]}
          />
          <ManagerRequestsTable requests={requests} />
        </>
      )}
    </PageShell>
  )
}
