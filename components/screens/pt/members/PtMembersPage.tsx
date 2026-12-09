import Link from "next/link"
import { ChevronRight, Users } from "lucide-react"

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
  getScheduleSessionStatus,
  isUpcomingScheduleSession,
  scheduleTimeZone,
} from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type SessionRow = {
  id: string
  member_id: string
  starts_at: string
  status: string
  users: { full_name: string | null } | null
}

type FeedbackRow = {
  session_id: string
}

type ClientSummary = {
  memberId: string
  name: string
  totalSessions: number
  upcomingSessions: number
  completedSessions: number
  feedbackCount: number
  lastSessionAt: string | null
  nextSessionAt: string | null
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: scheduleTimeZone,
})

function summarizeClients(sessions: SessionRow[], feedbacks: FeedbackRow[]) {
  const now = new Date()
  const feedbackSessionIds = new Set(
    feedbacks.map((feedback) => feedback.session_id)
  )
  const clients = new Map<string, ClientSummary>()

  for (const session of sessions) {
    const summary =
      clients.get(session.member_id) ??
      ({
        memberId: session.member_id,
        name: session.users?.full_name ?? "Member",
        totalSessions: 0,
        upcomingSessions: 0,
        completedSessions: 0,
        feedbackCount: 0,
        lastSessionAt: null,
        nextSessionAt: null,
      } satisfies ClientSummary)
    const startsAt = new Date(session.starts_at)
    const status = getScheduleSessionStatus(session, now)

    summary.totalSessions += 1

    if (status === "completed") {
      summary.completedSessions += 1
    }

    if (isUpcomingScheduleSession(session, now)) {
      summary.upcomingSessions += 1

      if (
        !summary.nextSessionAt ||
        startsAt < new Date(summary.nextSessionAt)
      ) {
        summary.nextSessionAt = session.starts_at
      }
    }

    if (startsAt < now) {
      if (
        !summary.lastSessionAt ||
        startsAt > new Date(summary.lastSessionAt)
      ) {
        summary.lastSessionAt = session.starts_at
      }
    }

    if (feedbackSessionIds.has(session.id)) {
      summary.feedbackCount += 1
    }

    clients.set(session.member_id, summary)
  }

  return Array.from(clients.values()).sort((first, second) =>
    first.name.localeCompare(second.name)
  )
}

export async function PtMembersPage() {
  const supabase = await createClient()
  const [sessionResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_pt_sessions")
      .select("id,member_id,starts_at,status,users:member_id(full_name)")
      .order("starts_at", { ascending: false }),
    supabase.from("pt_session_feedbacks").select("session_id"),
  ])

  const sessions = (sessionResult.data ?? []) as unknown as SessionRow[]
  const feedbacks = (feedbackResult.data ?? []) as unknown as FeedbackRow[]
  const clients = summarizeClients(sessions, feedbacks)

  const error = sessionResult.error ?? feedbackResult.error

  return (
    <PageShell
      title="My clients"
      description="Review your clients’ appointments and feedback history."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Client records could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {clients.length ? (
        <Card className="gap-0 py-0">
          <CardHeader className="border-b py-4 sm:px-5">
            <CardTitle>
              <h2>Client directory</h2>
            </CardTitle>
            <CardDescription>
              {clients.length} {clients.length === 1 ? "client" : "clients"}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <ul role="list" className="divide-y">
              {clients.map((client) => (
                <li
                  key={client.memberId}
                  className="grid items-center gap-x-6 gap-y-4 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold wrap-break-word">
                      {client.name}
                    </h3>
                    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                      {[
                        { label: "Total", value: client.totalSessions },
                        { label: "Upcoming", value: client.upcomingSessions },
                        { label: "Completed", value: client.completedSessions },
                        { label: "Feedback", value: client.feedbackCount },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <dt className="text-xs text-muted-foreground">
                            {label}
                          </dt>
                          <dd className="mt-0.5 font-medium tabular-nums">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 lg:col-start-1 xl:col-start-auto">
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Next session
                      </dt>
                      <dd className="mt-1">
                        {client.nextSessionAt ? (
                          <time dateTime={client.nextSessionAt}>
                            {date.format(new Date(client.nextSessionAt))}
                          </time>
                        ) : (
                          "None scheduled"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Last session
                      </dt>
                      <dd className="mt-1">
                        {client.lastSessionAt ? (
                          <time dateTime={client.lastSessionAt}>
                            {date.format(new Date(client.lastSessionAt))}
                          </time>
                        ) : (
                          "None yet"
                        )}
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
                      href={`/members/${client.memberId}/sessions`}
                      aria-label={`View sessions for ${client.name}`}
                    >
                      View sessions
                      <ChevronRight data-icon="inline-end" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : !error ? (
        <Card>
          <CardContent>
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Users />
                </EmptyMedia>
                <EmptyTitle>No clients yet</EmptyTitle>
                <EmptyDescription>
                  Clients appear after a member accepts your assignment and
                  pays.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : null}
    </PageShell>
  )
}
