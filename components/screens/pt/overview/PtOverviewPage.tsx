import Link from "next/link"
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  MessageSquareText,
  Users,
} from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { SummaryCard } from "@/components/SummaryCard"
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
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { formatToday, getGreeting, pluralize } from "@/lib/greeting"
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
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthenticatedUser(),
  ])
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
  const error = sessionResult.error ?? feedbackResult.error

  return (
    <PageShell
      variant="hero"
      eyebrow={formatToday()}
      title={getGreeting(user.fullName)}
      description={
        todaySessions.length
          ? `You have ${pluralize(todaySessions.length, "session")} today.`
          : upcomingSessions.length
            ? "No sessions today. Your next one is on the schedule."
            : "No sessions booked yet."
      }
      actions={
        <Button asChild size="lg">
          <Link href="/schedule">
            Open schedule
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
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

      <div className="motion-stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Today"
          description="Sessions booked"
          icon={CalendarClock}
          value={todaySessions.length}
        />
        <SummaryCard
          title="Upcoming"
          description="Sessions ahead"
          icon={CalendarDays}
          value={upcomingSessions.length}
        />
        <SummaryCard
          title="Clients"
          description="People you train"
          icon={Users}
          value={clients.size}
        />
        <SummaryCard
          title="Feedback due"
          description="Past sessions"
          icon={MessageSquareText}
          value={needsFeedback.length}
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)]">
        <Card className="min-w-0 gap-0 py-0">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b py-4 sm:px-5">
            <CardTitle>
              <h2>Upcoming sessions</h2>
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/schedule">
                All sessions
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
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
                        className="flex min-h-17 items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:px-5"
                      >
                        <time
                          dateTime={session.starts_at}
                          className="grid min-w-16 shrink-0 justify-items-center rounded-lg bg-accent px-2.5 py-1.5 leading-tight text-accent-foreground"
                        >
                          <span className="font-semibold tabular-nums">
                            {scheduleTime.format(startsAt)}
                          </span>
                          <span className="text-xs">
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
                    Booked sessions show up here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>

        <div className="grid min-w-0 gap-5">
          <Card className="min-w-0 gap-0 py-0">
            <CardHeader className="border-b py-4 sm:px-5">
              <CardTitle>
                <h2>Feedback to send</h2>
              </CardTitle>
              <CardDescription>Past sessions without notes</CardDescription>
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
                        <Button asChild variant="outline" size="sm">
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
                <CardDescription>Schedules you proposed</CardDescription>
              </div>
              <Button asChild variant="outline">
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
