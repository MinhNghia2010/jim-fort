import Link from "next/link"
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  MessageSquareText,
} from "lucide-react"

import {
  Bars,
  Metric,
  Ring,
  SummaryGrid,
  Trend,
} from "@/components/screens/shared/OverviewSummary"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  isUpcomingScheduleSession,
  scheduleShortDate,
  scheduleTime,
} from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type SessionRow = {
  id: string
  member_id: string
  session_number: number
  starts_at: string
  status: string
  users: { full_name: string | null } | null
}

type FeedbackRow = {
  session_id: string
}

export async function PtOverviewPage() {
  const supabase = await createClient()
  const [sessionResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_pt_sessions")
      .select(
        "id,member_id,session_number,starts_at,status,users:member_id(full_name)"
      )
      .order("starts_at", { ascending: true }),
    supabase.from("pt_session_feedbacks").select("session_id"),
  ])

  const sessions = (sessionResult.data ?? []) as unknown as SessionRow[]
  const feedbacks = (feedbackResult.data ?? []) as unknown as FeedbackRow[]
  const feedbackSessionIds = new Set(
    feedbacks.map((feedback) => feedback.session_id)
  )
  const now = new Date()
  const today = scheduleShortDate.format(now)
  const clients = new Set(sessions.map((session) => session.member_id))
  const todaySessions = sessions.filter(
    (session) => scheduleShortDate.format(new Date(session.starts_at)) === today
  )
  const upcomingSessions = sessions.filter((session) =>
    isUpcomingScheduleSession(session, now)
  )
  const needsFeedback = sessions.filter(
    (session) =>
      new Date(session.starts_at) < now && !feedbackSessionIds.has(session.id)
  )
  const day = 86_400_000
  const week = Array.from({ length: 7 }, (_, i) =>
    scheduleShortDate.format(new Date(now.getTime() - (6 - i) * day))
  )
  const dailyClients = week.map(() => new Set<string>())
  const dailyFeedback = week.map(() => 0)
  for (const session of sessions) {
    const i = week.indexOf(
      scheduleShortDate.format(new Date(session.starts_at))
    )
    if (i >= 0) dailyClients[i].add(session.member_id)
  }
  for (const session of needsFeedback) {
    const i = week.indexOf(
      scheduleShortDate.format(new Date(session.starts_at))
    )
    if (i >= 0) dailyFeedback[i]++
  }
  const nextWeek = upcomingSessions.filter(
    (session) => Date.parse(session.starts_at) < now.getTime() + 7 * day
  ).length
  const weekShare = upcomingSessions.length
    ? Math.round((nextWeek * 100) / upcomingSessions.length)
    : 0
  const timeSlots = [0, 0, 0]
  for (const session of todaySessions) {
    const hour = Number(
      scheduleTime.format(new Date(session.starts_at)).slice(0, 2)
    )
    timeSlots[hour < 12 ? 0 : hour < 17 ? 1 : 2]++
  }
  const error = sessionResult.error ?? feedbackResult.error

  return (
    <PageShell
      title="Overview"
      actions={
        <Button asChild>
          <Link href="/schedule">
            Open schedule
            <ChevronRight data-icon="inline-end" />
          </Link>
        </Button>
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Trainer overview could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      <SummaryGrid label="Training summary">
        <Metric
          title="Sessions today"
          value={todaySessions.length}
          info="Sessions before noon, from noon to 5 PM, and from 5 PM onward."
          caption={today}
          href="/schedule"
          action="See schedule"
        >
          <Bars values={timeSlots} />
        </Metric>
        <Metric
          title="Clients"
          value={clients.size}
          info="Distinct clients across all sessions. The line shows daily client counts over the last seven days."
          caption="Across all sessions"
          href="/members"
          action="See clients"
        >
          <Trend values={dailyClients.map((clients) => clients.size)} />
        </Metric>
        <Metric
          title="Upcoming sessions"
          value={upcomingSessions.length}
          info={`${weekShare}% of your upcoming sessions start in the next seven days.`}
          caption={`${nextWeek} in the next 7 days`}
          href={
            upcomingSessions.length
              ? `/schedule/sessions/${upcomingSessions[0].id}`
              : "/schedule"
          }
          action={upcomingSessions.length ? "See next session" : "See schedule"}
        >
          <Ring percent={weekShare} />
        </Metric>
        <Metric
          title="Feedback to send"
          value={needsFeedback.length}
          info="Past sessions without notes. Bars show outstanding sessions by day over the last seven days."
          caption={needsFeedback.length ? "Awaiting notes" : "All caught up"}
          href={
            needsFeedback.length
              ? `/schedule/sessions/${needsFeedback[0].id}`
              : "/schedule"
          }
          action={needsFeedback.length ? "Add feedback" : "See schedule"}
        >
          <Bars thin values={dailyFeedback} />
        </Metric>
      </SummaryGrid>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)]">
        <Card className="min-w-0 gap-0 py-0">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b py-4 sm:px-5">
            <CardTitle>
              <h2>Upcoming sessions</h2>
            </CardTitle>
            <Button asChild variant="secondary" size="sm">
              <Link href="/schedule">
                All sessions
                <ChevronRight data-icon="inline-end" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0">
            {upcomingSessions.length ? (
              <ul role="list" className="divide-y">
                {upcomingSessions.slice(0, 5).map((session) => {
                  const startsAt = new Date(session.starts_at)

                  return (
                    <li key={session.id}>
                      <Link
                        href={`/schedule/sessions/${session.id}`}
                        className="flex min-h-17 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
                      >
                        <time
                          dateTime={session.starts_at}
                          className="grid min-w-16 shrink-0 justify-items-center rounded-2xl bg-foreground/[0.05] px-2.5 py-1.5 leading-tight"
                        >
                          <span className="font-semibold tabular-nums">
                            {scheduleTime.format(startsAt)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {scheduleShortDate.format(startsAt)}
                          </span>
                        </time>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium wrap-break-word">
                            {session.users?.full_name ?? "Member"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Session {session.session_number}
                          </p>
                        </div>
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <Empty className="min-h-36">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarDays />
                  </EmptyMedia>
                  <EmptyTitle>No upcoming sessions</EmptyTitle>
                  <EmptyDescription>
                    New sessions will appear here once they are scheduled.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>

        <div className="grid min-w-0 gap-4">
          <Card className="min-w-0 gap-0 py-0">
            <CardHeader className="border-b py-4 sm:px-5">
              <CardTitle>
                <h2>Feedback to send</h2>
              </CardTitle>
              <CardDescription>
                Past sessions waiting for your notes.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              {needsFeedback.length ? (
                <ul role="list" className="divide-y">
                  {needsFeedback.slice(0, 5).map((session) => {
                    const memberName = session.users?.full_name ?? "Member"

                    return (
                      <li
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
                      >
                        <div className="min-w-0">
                          <p className="font-medium wrap-break-word">
                            {memberName}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Session {session.session_number} on{" "}
                            <time dateTime={session.starts_at}>
                              {scheduleShortDate.format(
                                new Date(session.starts_at)
                              )}
                            </time>
                          </p>
                        </div>
                        <Button asChild variant="secondary" size="sm">
                          <Link
                            href={`/schedule/sessions/${session.id}`}
                            aria-label={`Add feedback for ${memberName}, session ${session.session_number}`}
                          >
                            Add feedback
                          </Link>
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageSquareText />
                    </EmptyMedia>
                    <EmptyTitle>No feedback waiting</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>

          <Card className="gap-0">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 sm:px-5">
              <div>
                <CardTitle>
                  <h2>Assignment requests</h2>
                </CardTitle>
                <CardDescription>
                  Check proposed schedules and member decisions.
                </CardDescription>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href="/request">
                  <ClipboardList data-icon="inline-start" />
                  View requests
                </Link>
              </Button>
            </CardHeader>
          </Card>
        </div>
      </div>
    </PageShell>
  )
}
