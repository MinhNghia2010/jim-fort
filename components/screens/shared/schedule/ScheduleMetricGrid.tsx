import {
  Bars,
  Ring,
  shareOf,
} from "@/components/screens/shared/OverviewSummary"
import { RollingNumber } from "@/components/RollingNumber"
import {
  getScheduleSessionStatus,
  isUpcomingScheduleSession,
  scheduleMonthTitle,
  scheduleTimeZone,
  type CalendarWeek,
  type ScheduleSessionRow,
} from "@/lib/features/shared/schedule/utils"

type ScheduleMetricGridProps = {
  selectedMonth: Date
  calendarWeeks: CalendarWeek[]
  sessionsByDay: Map<string, ScheduleSessionRow[]>
  feedbackCount: number
  trainer?: boolean
}

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: scheduleTimeZone,
})

export function ScheduleMetricGrid({
  selectedMonth,
  calendarWeeks,
  sessionsByDay,
  feedbackCount,
  trainer,
}: ScheduleMetricGridProps) {
  const now = new Date()
  const month = scheduleMonthTitle.format(selectedMonth)
  const weeks = calendarWeeks
    .filter((week) => week.some((day) => day.inMonth))
    .map((week) =>
      week.flatMap((day) =>
        day.inMonth ? (sessionsByDay.get(day.key) ?? []) : []
      )
    )
  const sessions = weeks.flat()
  const upcoming = sessions.filter((session) =>
    isUpcomingScheduleSession(session, now)
  )
  const completed = sessions.filter(
    (session) => getScheduleSessionStatus(session, now) === "completed"
  ).length
  const metrics = [
    {
      label: "Sessions",
      value: sessions.length,
      detail: month,
    },
    {
      label: "Upcoming",
      value: upcoming.length,
      detail: upcoming.length
        ? `Next on ${shortDate.format(new Date(upcoming[0].starts_at))}`
        : "None remaining",
    },
    {
      label: "Completed",
      value: completed,
      detail: sessions.length
        ? `${Math.round((completed / sessions.length) * 100)}% of sessions`
        : "No sessions",
    },
    {
      label: "Feedback",
      value: feedbackCount,
      detail: trainer ? "To send" : "From your trainer",
    },
  ]

  return (
    <dl
      aria-label={month + " session summary"}
      className="tile-stagger grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4"
    >
      {metrics.map(({ label, value, detail }, index) => (
        <div key={label} className="summary-metric">
          <dt className="text-[13px] font-semibold opacity-80">{label}</dt>
          <dd className="flex items-end justify-between gap-2">
            <span className="grid gap-2">
              <span className="summary-value font-heading leading-tight font-semibold tracking-tight tabular-nums">
                <RollingNumber value={value} />
              </span>
              <span className="text-xs leading-5 opacity-75">{detail}</span>
            </span>
            <div
              className="summary-chart shrink-0"
              role="img"
              aria-label={
                index === 0
                  ? "Sessions by calendar week: " +
                    weeks.map((w) => w.length).join(", ")
                  : shareOf(value, sessions.length) + "% of sessions"
              }
            >
              {index === 0 ? (
                <Bars values={weeks.map((w) => w.length)} />
              ) : (
                <Ring percent={shareOf(value, sessions.length)} />
              )}
            </div>
          </dd>
        </div>
      ))}
    </dl>
  )
}
