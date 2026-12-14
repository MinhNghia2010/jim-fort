import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { sortSubscriptionSlots } from "@/lib/features/shared/subscriptions/detail-utils"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

import {
  ManagerRequestPreferences,
  type ManagerRequestPreference,
} from "./ManagerRequestPreferences"

type Props = {
  requestId: string
}

type RequestRow = {
  id: string
  status: string
  users: { full_name: string | null } | null
  membership_packages: { name: string | null } | null
}

type AssignmentRow = {
  id: string
  status: string
  users: { full_name: string | null } | null
}

export async function ManagerRequestDetailPage({ requestId }: Props) {
  const supabase = await createClient()
  const [requestResult, preferenceResult, assignmentResult] = await Promise.all(
    [
      supabase
        .from("membership_subscriptions")
        .select(
          "id,status,facility_id,users:member_id(full_name),membership_packages(name)"
        )
        .eq("id", requestId)
        .single(),
      supabase
        .from("membership_pt_preferences")
        .select(
          "sessions_per_week,preferred_pt_id,preferred_pt:preferred_pt_id(full_name),preferred_pt_gender,experience_level,training_goal,notes,membership_pt_preference_time_slots(day_of_week,start_time,end_time)"
        )
        .eq("subscription_id", requestId)
        .maybeSingle(),
      supabase
        .from("membership_pt_assignments")
        .select("id,status,users:pt_id(full_name)")
        .eq("subscription_id", requestId)
        .order("created_at", { ascending: false }),
    ]
  )

  const request = requestResult.data as unknown as RequestRow | null
  const preference =
    preferenceResult.data as unknown as ManagerRequestPreference | null
  const preferenceSlots = sortSubscriptionSlots(
    preference?.membership_pt_preference_time_slots
  )
  const assignments = (assignmentResult.data ??
    []) as unknown as AssignmentRow[]
  const pendingAssignment = assignments.find(
    (assignment) => assignment.status === "pending_member_decision"
  )
  const error =
    requestResult.error ?? preferenceResult.error ?? assignmentResult.error
  const isPaymentRequest = request?.status === "pending_payment"
  const showTrainingDetails =
    !isPaymentRequest || preference !== null || assignments.length > 0
  const memberName = request?.users?.full_name ?? "Member"
  const planName = request?.membership_packages?.name ?? "Membership"

  return (
    <PageShell
      title={isPaymentRequest ? "Payment request" : "PT setup request"}
      description={
        request
          ? `${memberName} · ${planName}`
          : "Review the member's subscription request."
      }
      parents={[{ label: "Requests", href: "/request" }]}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Request could not be fully loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {request ? (
        <div
          className={cn(
            "grid gap-4",
            showTrainingDetails &&
              "xl:grid-cols-[minmax(0,1fr)_minmax(19rem,0.55fr)]"
          )}
        >
          <Card
            className={cn(
              "min-w-0 self-start",
              showTrainingDetails ? "xl:col-start-2 xl:row-start-1" : "max-w-xl"
            )}
          >
            <CardHeader className="border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle role="heading" aria-level={2}>
                  Next step
                </CardTitle>
                <StatusBadge status={request.status} showDot />
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm wrap-anywhere">
              {isPaymentRequest ? (
                <>
                  <p className="text-muted-foreground">
                    View the subscription for pricing and payment history.
                  </p>
                  <Button asChild variant="outline" className="w-fit">
                    <Link href={`/subscriptions/${request.id}`}>
                      View subscription
                      <ArrowRight data-icon="inline-end" aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              ) : pendingAssignment ? (
                <>
                  <h3 className="font-medium">Waiting for member decision</h3>
                  <p className="text-muted-foreground">
                    The member is reviewing a proposal for{" "}
                    {pendingAssignment.users?.full_name ?? "the trainer"}.
                  </p>
                </>
              ) : !preference ? (
                <>
                  <h3 className="font-medium">
                    Waiting for member preferences
                  </h3>
                  <p className="text-muted-foreground">
                    The member needs to share their training preferences before
                    you can propose a trainer and schedule.
                  </p>
                </>
              ) : request.status !== "pending_pt_setup" ? (
                <>
                  <p className="text-muted-foreground">
                    Trainer assignment has closed for this subscription.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    Propose a trainer and weekly schedule for the member to
                    review.
                  </p>
                  <Button asChild className="w-fit">
                    <Link href={`/request/${request.id}/response`}>
                      Create response
                      <ArrowRight data-icon="inline-end" aria-hidden="true" />
                    </Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {showTrainingDetails ? (
            <div className="grid min-w-0 content-start gap-4 xl:col-start-1 xl:row-start-1">
              <Card>
                <CardHeader className="border-b">
                  <CardTitle role="heading" aria-level={2}>
                    Training preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="@container">
                  <ManagerRequestPreferences
                    preference={preference}
                    slots={preferenceSlots}
                  />
                </CardContent>
              </Card>

              <Card className="gap-0 py-0">
                <CardHeader className="border-b py-4">
                  <CardTitle role="heading" aria-level={2}>
                    Trainer assignment history
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                  {assignments.length ? (
                    <ul role="list" className="divide-y">
                      {assignments.map((assignment) => (
                        <li
                          key={assignment.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6"
                        >
                          <span className="min-w-0 font-medium wrap-anywhere">
                            {assignment.users?.full_name ?? "Trainer"}
                          </span>
                          <StatusBadge status={assignment.status} showDot />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-4 py-4 text-muted-foreground sm:px-6">
                      No trainer assignment has been proposed.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  )
}
