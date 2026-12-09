import { CalendarClock, SearchX } from "lucide-react"
import Link from "next/link"

import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { createClient } from "@/lib/supabase/server"

interface PtRequestDetailPageProps {
  requestId: string
}

type AssignmentRow = {
  id: string
  subscription_id: string
  status: string
  schedule_starts_on: string | null
  schedule_timezone: string
  schedule_note: string | null
  member_response_note: string | null
  assigned_at: string
  membership_pt_assignment_schedule_slots:
    | { day_of_week: number; start_time: string; end_time: string }[]
    | null
}

type SubscriptionRow = {
  id: string
  status: string
  users: { full_name: string | null; phone: string | null } | null
  membership_packages: { name: string | null } | null
}

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

const startDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

function PtRequestNotFound({ requestId }: PtRequestDetailPageProps) {
  return (
    <PageShell
      backHref="/request"
      backLabel="Back to requests"
      title="Request not found"
      description="The requested assignment is unavailable."
    >
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchX className="size-5 text-muted-foreground" />
            No matching request
          </CardTitle>
          <CardDescription>
            No accessible request matched{" "}
            <span className="font-mono wrap-anywhere text-foreground">
              {requestId}
            </span>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/request">Return to requests</Link>
          </Button>
        </CardContent>
      </Card>
    </PageShell>
  )
}

export async function PtRequestDetailPage({
  requestId,
}: PtRequestDetailPageProps) {
  const user = await getAuthenticatedUser()
  const supabase = await createClient()
  const [assignmentResult, subscriptionResult] = await Promise.all([
    supabase
      .from("membership_pt_assignments")
      .select(
        "id, subscription_id, status, schedule_starts_on, schedule_timezone, schedule_note, member_response_note, assigned_at, membership_pt_assignment_schedule_slots(day_of_week, start_time, end_time)"
      )
      .eq("subscription_id", requestId)
      .eq("pt_id", user.id)
      .order("assigned_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("membership_subscriptions")
      .select(
        "id, status, users:member_id(full_name, phone), membership_packages(name)"
      )
      .eq("id", requestId)
      .maybeSingle(),
  ])
  const assignment = assignmentResult.data as unknown as AssignmentRow | null
  const subscription =
    subscriptionResult.data as unknown as SubscriptionRow | null
  const memberName = assignment ? subscription?.users?.full_name : null
  const error = assignmentResult.error ?? subscriptionResult.error
  const slots =
    assignment?.membership_pt_assignment_schedule_slots?.sort(
      (first, second) =>
        first.day_of_week - second.day_of_week ||
        first.start_time.localeCompare(second.start_time)
    ) ?? []

  if (!assignment && !error) {
    return <PtRequestNotFound requestId={requestId} />
  }

  return (
    <PageShell
      backHref="/request"
      backLabel="Back to requests"
      title={memberName ?? "Assignment details"}
      description="Review the proposed training schedule and the member’s response."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Request could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {assignment ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>
                <h2>Assignment details</h2>
              </CardTitle>
              <CardDescription className="wrap-break-word">
                {subscription?.membership_packages?.name ?? "Membership"}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Assignment status
                  </dt>
                  <dd className="mt-1">
                    <StatusBadge status={assignment.status} showDot>
                      {assignment.status === "pending_member_decision"
                        ? "Awaiting member"
                        : undefined}
                    </StatusBadge>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Subscription status
                  </dt>
                  <dd className="mt-1">
                    <StatusBadge status={subscription?.status} showDot />
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Assigned</dt>
                  <dd className="mt-1 font-medium">
                    <time dateTime={assignment.assigned_at}>
                      {dateFormatter.format(new Date(assignment.assigned_at))}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Proposed start
                  </dt>
                  <dd className="mt-1 font-medium">
                    {assignment.schedule_starts_on ? (
                      <time dateTime={assignment.schedule_starts_on}>
                        {startDateFormatter.format(
                          new Date(assignment.schedule_starts_on)
                        )}
                      </time>
                    ) : (
                      "Not recorded"
                    )}
                  </dd>
                </div>
              </dl>
              <div className="grid gap-1.5 border-t pt-4">
                <h3 className="font-medium">Manager note</h3>
                <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap text-muted-foreground">
                  {assignment.schedule_note ?? "No note was added."}
                </p>
              </div>
              <div className="grid gap-1.5 border-t pt-4">
                <h3 className="font-medium">Member response</h3>
                <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap text-muted-foreground">
                  {assignment.member_response_note ?? "No member response yet."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 py-0">
            <CardHeader className="border-b py-4">
              <CardTitle>
                <h2 className="flex items-center gap-2">
                  <CalendarClock
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  Weekly schedule
                </h2>
              </CardTitle>
              <CardDescription>
                Proposed times in {assignment.schedule_timezone}.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              {slots.length ? (
                <ul role="list" className="divide-y">
                  {slots.map((slot) => (
                    <li
                      key={`${slot.day_of_week}-${slot.start_time}`}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"
                    >
                      <p className="font-medium">{days[slot.day_of_week]}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {slot.start_time.slice(0, 5)}–
                        {slot.end_time.slice(0, 5)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-4 text-muted-foreground">
                  No weekly times were proposed.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </PageShell>
  )
}
