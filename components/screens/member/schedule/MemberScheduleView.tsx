import { ScheduleMetricGrid } from "@/components/screens/shared/schedule/ScheduleMetricGrid"
import Link from "next/link"
import { days, schedule, type Plan } from "@/lib/features/member/workouts/plan"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PageShell } from "@/components/PageShell"
import { ScheduleCalendarCard } from "@/components/screens/shared/schedule/ScheduleCalendarCard"
import { ScheduleEmptyState } from "@/components/screens/shared/schedule/ScheduleEmptyState"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  buildScheduleCalendarWeeks,
  groupScheduleSessionsByDay,
  type ScheduleFeedbackRow,
  type ScheduleSessionRow,
} from "@/lib/features/shared/schedule/utils"

type MemberScheduleViewProps = {
  year: number
  monthIndex: number
  monthSessions: ScheduleSessionRow[]
  hasSessions: boolean
  feedbacks: ScheduleFeedbackRow[]
  error?: { message: string } | null
  plan?: Plan | null
}

export function MemberScheduleView({
  year,
  monthIndex,
  monthSessions,
  hasSessions,
  feedbacks,
  error,
  plan,
}: MemberScheduleViewProps) {
  const selectedMonth = new Date(year, monthIndex, 1)
  const previousMonth = new Date(year, monthIndex - 1, 1)
  const nextMonth = new Date(year, monthIndex + 1, 1)
  const calendarWeeks = buildScheduleCalendarWeeks(year, monthIndex)
  const feedbackBySession = new Map(
    feedbacks.map((feedback) => [feedback.session_id, feedback])
  )
  const sessionsByDay = groupScheduleSessionsByDay(monthSessions)
  const feedbackReceivedCount = monthSessions.filter((session) =>
    feedbackBySession.has(session.id)
  ).length

  return (
    <PageShell title="Schedule" description="Your personal training sessions.">
      {hasSessions && (
        <ScheduleMetricGrid
          selectedMonth={selectedMonth}
          calendarWeeks={calendarWeeks}
          sessionsByDay={sessionsByDay}
          feedbackCount={feedbackReceivedCount}
        />
      )}
      {plan && (
        <Card>
          <CardHeader>
            <CardTitle>Weekly workouts</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-5">
              {schedule(plan).map((s) => (
                <div className="text-sm" key={s.day}>
                  <p className="font-semibold">{days[s.day]}</p>
                  <p className="text-muted-foreground">
                    {s.title} · {plan.answers.minutes} min
                  </p>
                </div>
              ))}
            </div>
            <Button asChild variant="outline">
              <Link href="/workouts">Open routine</Link>
            </Button>
          </CardContent>
        </Card>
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
      ) : (
        <ScheduleEmptyState description="Your sessions will appear after you accept your trainer assignment and pay for your subscription." />
      )}
    </PageShell>
  )
}
