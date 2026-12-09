import { ClipboardList } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import {
  PtRequestsList,
  type PtAssignmentRequest,
} from "@/components/screens/pt/requests/PtRequestsList"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { createClient } from "@/lib/supabase/server"

export async function PtRequestsPage() {
  const user = await getAuthenticatedUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_pt_assignments")
    .select(
      `
            id,
            subscription_id,
            status,
            schedule_starts_on,
            schedule_note,
            assigned_at,
            membership_subscriptions(
              id,
              status,
              users:member_id(full_name, phone),
              membership_packages(name)
            )
          `
    )
    .eq("pt_id", user.id)
    .order("assigned_at", { ascending: false })
  const assignments = (data ?? []) as unknown as PtAssignmentRequest[]

  return (
    <PageShell
      title="Assignment requests"
      description="Review proposed training schedules and track member decisions."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Requests could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {assignments.length ? (
        <Card className="gap-0 py-0">
          <CardContent className="px-0">
            <PtRequestsList assignments={assignments} />
          </CardContent>
        </Card>
      ) : !error ? (
        <Card>
          <CardContent>
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClipboardList />
                </EmptyMedia>
                <EmptyTitle>No assignment requests</EmptyTitle>
                <EmptyDescription>
                  Requests appear here when a manager proposes you as a trainer
                  for a member.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : null}
    </PageShell>
  )
}
