import { RecordsTable } from "@/components/table/RecordsTable"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"
import { CalendarDays } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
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
  const error = sessionResult.error ?? feedbackResult.error

  return (
    <PageShell
      title={memberName ?? "Client sessions"}
      description="Training appointments and feedback for this client."
      parents={[{ label: "My clients", href: "/members" }]}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Client sessions could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {sessions.length ? (
        <RecordsTable
          title="Training sessions"
          noun="sessions"
          initialSort="date_asc"
          monthLabel="Filter sessions by month"
          columns={[
            { key: "session", label: "Session" },
            { key: "date", label: "Schedule" },
            { key: "status", label: "Status" },
            { key: "feedback", label: "Feedback" },
          ]}
          summary={[
            {
              label: "Total sessions",
              tag: "all",
              caption: "All appointments",
              action: "View all",
            },
            {
              label: "Upcoming",
              tag: "upcoming",
              caption: "Future appointments",
              action: "View upcoming",
            },
            {
              label: "Completed",
              tag: "completed",
              caption: "Finished sessions",
              action: "View completed",
            },
            {
              label: "Feedback sent",
              tag: "feedback",
              caption: "Sessions with feedback",
              action: "View feedback",
            },
          ]}
          rows={sessions.map((s) => {
            const status = getScheduleSessionStatus(s, now)
            const feedback = feedbackBySession.get(s.id)
            return {
              id: s.id,
              href: "/schedule/sessions/" + s.id,
              date: s.starts_at,
              tags: [
                status,
                isUpcomingScheduleSession(s, now) ? "upcoming" : "",
                feedback ? "feedback" : "",
              ],
              fields: {
                session: {
                  text: "Session " + s.session_number,
                  sort: s.session_number,
                },
                date: {
                  text: date.formatRange(
                    new Date(s.starts_at),
                    new Date(s.ends_at)
                  ),
                  sort: Date.parse(s.starts_at),
                },
                status: { text: formatSubscriptionLabel(status), status },
                feedback: {
                  text: formatSubscriptionLabel(feedback?.status ?? "not sent"),
                  status: feedback?.status ?? "not sent",
                },
              },
            }
          })}
        />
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
