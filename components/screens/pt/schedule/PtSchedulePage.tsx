import { ScheduleMetricGrid } from "@/components/screens/shared/schedule/ScheduleMetricGrid"
import { PageShell } from "@/components/PageShell"
import { ScheduleCalendarCard } from "@/components/screens/shared/schedule/ScheduleCalendarCard"
import { ScheduleEmptyState } from "@/components/screens/shared/schedule/ScheduleEmptyState"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getPtScheduleData } from "@/lib/features/pt/schedule/data"
import {
  buildScheduleCalendarWeeks,
  groupScheduleSessionsByDay,
  parseScheduleMonth,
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
  const { error, feedbacks, monthSessions, hasSessions } =
    await getPtScheduleData(selectedMonth, nextMonth)
  const feedbackBySession = new Map(
    feedbacks.map((feedback) => [feedback.session_id, feedback])
  )
  const sessionsByDay = groupScheduleSessionsByDay(monthSessions)
  const now = new Date()
  const feedbackNeededCount = monthSessions.filter(
    (session) =>
      new Date(session.starts_at) < now && !feedbackBySession.has(session.id)
  ).length

  return (
    <PageShell
      title="Schedule"
      description="See your training appointments and open a session to send feedback."
    >
      {hasSessions && (
        <ScheduleMetricGrid
          selectedMonth={selectedMonth}
          calendarWeeks={calendarWeeks}
          sessionsByDay={sessionsByDay}
          feedbackCount={feedbackNeededCount}
          trainer
        />
      )}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Schedule could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {hasSessions ? (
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
      ) : (
        <ScheduleEmptyState description="Sessions appear after a member accepts your assignment and pays." />
      )}
    </PageShell>
  )
}
