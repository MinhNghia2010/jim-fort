import { PageShell } from "@/components/PageShell"
import { ScheduleCalendarCard } from "@/components/screens/shared/schedule/ScheduleCalendarCard"
import { ScheduleEmptyState } from "@/components/screens/shared/schedule/ScheduleEmptyState"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getMemberScheduleData } from "@/lib/features/member/schedule/data"
import {
  buildScheduleCalendarWeeks,
  getScheduleMonthSessions,
  getScheduleSessionStatus,
  groupScheduleSessionsByDay,
  isUpcomingScheduleSession,
  parseScheduleMonth,
} from "@/lib/features/shared/schedule/utils"

type MemberSchedulePageProps = {
  month?: string
}

export async function MemberSchedulePage({ month }: MemberSchedulePageProps) {
  const { year, monthIndex } = parseScheduleMonth(month)
  const selectedMonth = new Date(year, monthIndex, 1)
  const previousMonth = new Date(year, monthIndex - 1, 1)
  const nextMonth = new Date(year, monthIndex + 1, 1)
  const calendarWeeks = buildScheduleCalendarWeeks(year, monthIndex)
  const { error, feedbacks, sessions } = await getMemberScheduleData()
  const feedbackBySession = new Map(
    feedbacks.map((feedback) => [feedback.session_id, feedback])
  )
  const monthSessions = getScheduleMonthSessions(sessions, year, monthIndex)
  const sessionsByDay = groupScheduleSessionsByDay(monthSessions)
  const now = new Date()
  const upcomingCount = monthSessions.filter((session) =>
    isUpcomingScheduleSession(session, now)
  ).length
  const completedCount = monthSessions.filter(
    (session) => getScheduleSessionStatus(session, now) === "completed"
  ).length
  const feedbackReceivedCount = monthSessions.filter((session) =>
    feedbackBySession.has(session.id)
  ).length
  const monthlySummary = [
    { label: "Sessions", count: monthSessions.length },
    { label: "Upcoming", count: upcomingCount },
    { label: "Completed", count: completedCount },
    { label: "With trainer feedback", count: feedbackReceivedCount },
  ]

  return (
    <PageShell title="Schedule" description="Your personal training sessions.">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Schedule could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {sessions.length ? (
        <>
          <ScheduleCalendarCard
            calendarWeeks={calendarWeeks}
            description={
              feedbackReceivedCount
                ? "Open a session for details and any feedback from your trainer."
                : "Open a session to view its details."
            }
            feedbackBySession={feedbackBySession}
            nextMonth={nextMonth}
            participantFallback="Trainer"
            previousMonth={previousMonth}
            selectedMonth={selectedMonth}
            sessionsByDay={sessionsByDay}
          />

          <dl
            aria-label="Monthly session summary"
            className="grid grid-cols-2 gap-x-4 gap-y-2 border-y py-3 text-sm sm:grid-cols-4"
          >
            {monthlySummary.map(({ label, count }) => (
              <div
                key={label}
                className="flex flex-wrap items-baseline gap-x-2"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <ScheduleEmptyState description="Your sessions will appear after you accept your trainer assignment and pay for your subscription." />
      )}
    </PageShell>
  )
}
