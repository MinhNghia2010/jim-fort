import Link from "next/link"
import { CalendarDays, ChevronRight } from "lucide-react"

import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  getScheduleSessionStatus,
  isUpcomingScheduleSession,
  scheduleTimeZone,
} from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type Props = {
  memberId: string
}

type SessionRow = {
  id: string
  session_number: number
  starts_at: string
  ends_at: string
  status: string
  users: { full_name: string | null } | null
}

type FeedbackRow = {
  session_id: string
  status: string
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: scheduleTimeZone,
})

export async function PtMemberSessionsPage({ memberId }: Props) {
  const supabase = await createClient()
  const [sessionResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_pt_sessions")
      .select(
        "id,session_number,starts_at,ends_at,status,users:member_id(full_name)"
      )
      .eq("member_id", memberId)
      .order("starts_at", { ascending: true }),
    supabase.from("pt_session_feedbacks").select("session_id,status"),
  ])

  const sessions = (sessionResult.data ?? []) as unknown as SessionRow[]
  const feedbacks = (feedbackResult.data ?? []) as unknown as FeedbackRow[]
  const feedbackBySession = new Map(
    feedbacks.map((feedback) => [feedback.session_id, feedback])
  )
  const memberName = sessions[0]?.users?.full_name
  const now = new Date()
  const upcomingCount = sessions.filter((session) =>
    isUpcomingScheduleSession(session, now)
  ).length
  const completedCount = sessions.filter(
    (session) => getScheduleSessionStatus(session, now) === "completed"
  ).length
  const feedbackCount = sessions.filter((session) =>
    feedbackBySession.has(session.id)
  ).length
  const error = sessionResult.error ?? feedbackResult.error

  return (
    <PageShell
      title={memberName ?? "Client sessions"}
      description="Training appointments and feedback for this client."
      backHref="/members"
      backLabel="Back to clients"
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Client sessions could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {sessions.length ? (
        <>
          <MetricStrip
            label="Client session summary"
            items={[
              { label: "Total sessions", value: sessions.length },
              { label: "Upcoming", value: upcomingCount },
              { label: "Completed", value: completedCount },
              { label: "Feedback sent", value: feedbackCount },
            ]}
          />

          <Card className="gap-0 py-0">
            <CardHeader className="border-b py-4 sm:px-5">
              <CardTitle>
                <h2>Training sessions</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              <ul role="list" className="divide-y">
                {sessions.map((session) => {
                  const feedback = feedbackBySession.get(session.id)

                  return (
                    <li
                      key={session.id}
                      className="grid items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
                    >
                      <div className="min-w-0">
                        <h3 className="font-semibold">
                          Session {session.session_number}
                        </h3>
                        <p className="mt-0.5 text-muted-foreground">
                          {date.formatRange(
                            new Date(session.starts_at),
                            new Date(session.ends_at)
                          )}
                        </p>
                      </div>

                      <dl className="flex flex-wrap gap-x-5 gap-y-3 lg:col-start-1 xl:col-start-auto">
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            Status
                          </dt>
                          <dd className="mt-1">
                            <StatusBadge
                              status={getScheduleSessionStatus(session, now)}
                              showDot
                            />
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            Feedback
                          </dt>
                          <dd className="mt-1">
                            <StatusBadge
                              status={feedback?.status ?? "not sent"}
                              showDot
                            />
                          </dd>
                        </div>
                      </dl>

                      <Button
                        asChild
                        size="lg"
                        variant="outline"
                        className="justify-self-start lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-auto"
                      >
                        <Link
                          href={`/schedule/sessions/${session.id}`}
                          aria-label={`View session ${session.session_number}`}
                        >
                          View session
                          <ChevronRight data-icon="inline-end" />
                        </Link>
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        </>
      ) : !error ? (
        <Card>
          <CardContent>
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarDays />
                </EmptyMedia>
                <EmptyTitle>No sessions for this client</EmptyTitle>
                <EmptyDescription>
                  Sessions appear here after the member accepts the assignment
                  and pays.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : null}
    </PageShell>
  )
}
