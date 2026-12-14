import { ActiveCount } from "@/components/screens/owner/Catalog"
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
  return (
    <PageShell
      title="Requests"
      actions={
        !error && <ActiveCount label="pending" count={requests.length} />
      }
      description="Review subscriptions waiting for payment or a trainer assignment."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Requests could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : (
        <ManagerRequestsTable requests={requests} />
      )}
    </PageShell>
  )
}
