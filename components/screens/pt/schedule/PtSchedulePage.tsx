import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import { ScheduleCalendarCard } from "@/components/screens/shared/schedule/ScheduleCalendarCard"
import { ScheduleEmptyState } from "@/components/screens/shared/schedule/ScheduleEmptyState"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getPtScheduleData } from "@/lib/features/pt/schedule/data"
import {
  buildScheduleCalendarWeeks,
  getScheduleMonthSessions,
  getScheduleSessionStatus,
  groupScheduleSessionsByDay,
  isUpcomingScheduleSession,
  parseScheduleMonth,
  scheduleMonthTitle,
} from "@/lib/features/shared/schedule/utils"

type PtSchedulePageProps = {
  month?: string
}

export async function PtSchedulePage({ month }: PtSchedulePageProps) {
  const { year, monthIndex } = parseScheduleMonth(month)
  const selectedMonth = new Date(year, monthIndex, 1)
  const previousMonth = new Date(year, monthIndex - 1, 1)
  const nextMonth = new Date(year, monthIndex + 1, 1)
  const calendarWeeks = buildScheduleCalendarWeeks(year, monthIndex)
  const { error, feedbacks, sessions } = await getPtScheduleData()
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
  const feedbackNeededCount = monthSessions.filter(
    (session) =>
      new Date(session.starts_at) < now && !feedbackBySession.has(session.id)
  ).length

  return (
    <PageShell
      title="Schedule"
      description="See your training appointments and open a session to send feedback."
    >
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
              monthSessions.length
                ? "Select a session to view its details."
                : "No sessions scheduled this month."
            }
            feedbackBySession={feedbackBySession}
            nextMonth={nextMonth}
            participantFallback="Member"
            previousMonth={previousMonth}
            selectedMonth={selectedMonth}
            sessionsByDay={sessionsByDay}
          />
          <MetricStrip
            label={`${scheduleMonthTitle.format(selectedMonth)} summary`}
            items={[
              { label: "Sessions this month", value: monthSessions.length },
              { label: "Upcoming", value: upcomingCount },
              { label: "Completed", value: completedCount },
              { label: "Feedback to send", value: feedbackNeededCount },
            ]}
          />
        </>
      ) : (
        <ScheduleEmptyState description="Sessions appear after a member accepts your assignment and pays." />
      )}
    </PageShell>
  )
}
