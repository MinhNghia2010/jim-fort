import { Card, CardContent } from "@/components/ui/card"
import { Users } from "lucide-react"
import { RecordsTable } from "@/components/table/RecordsTable"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
        <RecordsTable
          title="Client directory"
          noun="clients"
          initialSort="name_asc"
          columns={[
            { key: "name", label: "Client" },
            { key: "next", label: "Next session" },
            { key: "last", label: "Last session" },
            { key: "total", label: "Total", numeric: true },
            { key: "upcoming", label: "Upcoming", numeric: true },
            { key: "completed", label: "Completed", numeric: true },
            { key: "feedback", label: "Feedback", numeric: true },
          ]}
          summary={[
            {
              label: "Clients",
              tag: "all",
              caption: "Training clients",
              action: "View all",
            },
            {
              label: "Upcoming",
              tag: "upcoming",
              caption: "With future sessions",
              action: "View scheduled",
            },
            {
              label: "Completed",
              tag: "completed",
              caption: "With completed sessions",
              action: "View clients",
            },
            {
              label: "Feedback",
              tag: "feedback",
              caption: "With trainer feedback",
              action: "View feedback history",
            },
          ]}
          rows={clients.map((c) => ({
            id: c.memberId,
            href: "/members/" + c.memberId + "/sessions",
            tags: [
              c.upcomingSessions ? "upcoming" : "",
              c.completedSessions ? "completed" : "",
              c.feedbackCount ? "feedback" : "",
            ],
            fields: {
              name: { text: c.name },
              next: {
                text: c.nextSessionAt
                  ? date.format(new Date(c.nextSessionAt))
                  : "None scheduled",
                sort: c.nextSessionAt,
              },
              last: {
                text: c.lastSessionAt
                  ? date.format(new Date(c.lastSessionAt))
                  : "None yet",
                sort: c.lastSessionAt,
              },
              total: { text: String(c.totalSessions), sort: c.totalSessions },
              upcoming: {
                text: String(c.upcomingSessions),
                sort: c.upcomingSessions,
              },
              completed: {
                text: String(c.completedSessions),
                sort: c.completedSessions,
              },
              feedback: {
                text: String(c.feedbackCount),
                sort: c.feedbackCount,
              },
            },
          }))}
        />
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
