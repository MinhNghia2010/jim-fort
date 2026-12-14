import Link from "@/components/WorkspaceLink"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"

import {
  formatScheduleSessionRange,
  getScheduleSessionStatus,
  scheduleDayNumber,
  scheduleMonthParam,
  scheduleMonthTitle,
  scheduleSessionClass,
  scheduleShortDate,
  scheduleTime,
  scheduleWeekdays,
  type CalendarWeek,
  type ScheduleFeedbackRow,
  type ScheduleSessionRow,
} from "@/lib/features/shared/schedule/utils"

type ScheduleCalendarCardProps = {
  calendarWeeks: CalendarWeek[]
  description: string
  feedbackBySession: Map<string, ScheduleFeedbackRow>
  nextMonth: Date
  participantFallback: string
  previousMonth: Date
  selectedMonth: Date
  sessionsByDay: Map<string, ScheduleSessionRow[]>
}

export function ScheduleCalendarCard({
  calendarWeeks,
  description,
  feedbackBySession,
  nextMonth,
  participantFallback,
  previousMonth,
  selectedMonth,
  sessionsByDay,
}: ScheduleCalendarCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle>{scheduleMonthTitle.format(selectedMonth)}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/schedule?month=${scheduleMonthParam(previousMonth)}`}>
              <ChevronLeft data-icon="inline-start" />
              Previous
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/schedule">This month</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/schedule?month=${scheduleMonthParam(nextMonth)}`}>
              Next
              <ChevronRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="@container/calendar px-1.5 sm:px-5">
        <div className="overflow-hidden rounded-2xl border">
          <div
            aria-label="Monthly training calendar"
            className="w-full"
            role="table"
          >
            <ScheduleCalendarHeader />
            <div
              key={scheduleMonthParam(selectedMonth)}
              className="calendar-days"
              role="rowgroup"
            >
              {calendarWeeks.map((week) => (
                <div
                  key={week[0]?.key}
                  className="grid border-b last:border-b-0"
                  role="row"
                  style={{
                    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  }}
                >
                  {week.map((day, dayIndex) => (
                    <ScheduleCalendarDayCell
                      day={day}
                      dayIndex={dayIndex}
                      feedbackBySession={feedbackBySession}
                      key={day.key}
                      participantFallback={participantFallback}
                      sessions={sessionsByDay.get(day.key) ?? []}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ScheduleCalendarHeader() {
  return (
    <div
      className="grid border-b bg-muted/60"
      role="row"
      style={{
        gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
      }}
    >
      {scheduleWeekdays.map((weekday) => (
        <div
          key={weekday}
          className="py-2 text-center text-xs font-medium @min-[40rem]/calendar:p-3 @min-[40rem]/calendar:text-left @min-[40rem]/calendar:text-sm"
          role="columnheader"
        >
          {weekday}
        </div>
      ))}
    </div>
  )
}

type ScheduleCalendarDayCellProps = {
  day: CalendarWeek[number]
  dayIndex: number
  feedbackBySession: Map<string, ScheduleFeedbackRow>
  participantFallback: string
  sessions: ScheduleSessionRow[]
}

function ScheduleCalendarDayCell({
  day,
  dayIndex,
  feedbackBySession,
  participantFallback,
  sessions,
}: ScheduleCalendarDayCellProps) {
  return (
    <div
      className={`min-h-20 min-w-0 p-0.5 @min-[40rem]/calendar:min-h-36 @min-[40rem]/calendar:p-2 ${
        dayIndex < scheduleWeekdays.length - 1 ? "border-r" : ""
      } ${day.inMonth ? "bg-background" : "bg-muted/20"}`}
      role="cell"
    >
      <div className="mb-1 flex items-center justify-center py-1 @min-[40rem]/calendar:mb-2 @min-[40rem]/calendar:justify-between @min-[40rem]/calendar:py-0">
        <span
          className={`text-sm ${
            day.inMonth ? "font-medium" : "text-muted-foreground"
          }`}
        >
          {scheduleDayNumber.format(day.date)}
        </span>
        {sessions.length ? (
          <Badge
            className="hidden @min-[40rem]/calendar:inline-flex"
            variant="secondary"
          >
            {sessions.length}
          </Badge>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        {sessions.map((session) => (
          <ScheduleSessionPopover
            feedback={feedbackBySession.get(session.id)}
            key={session.id}
            participantFallback={participantFallback}
            session={session}
          />
        ))}
      </div>
    </div>
  )
}

type ScheduleSessionPopoverProps = {
  feedback: ScheduleFeedbackRow | undefined
  participantFallback: string
  session: ScheduleSessionRow
}

function ScheduleSessionPopover({
  feedback,
  participantFallback,
  session,
}: ScheduleSessionPopoverProps) {
  const participantName = session.users?.full_name ?? participantFallback
  const status = getScheduleSessionStatus(session)
  const time = scheduleTime.format(new Date(session.starts_at))

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${time} · ${participantName}`}
          className={`flex min-h-8 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-lg border py-1 text-left text-[10px] shadow-sm transition-colors @min-[19rem]/calendar:text-xs @min-[40rem]/calendar:justify-start @min-[40rem]/calendar:px-1 @min-[60rem]/calendar:flex-row @min-[60rem]/calendar:gap-1.5 @min-[60rem]/calendar:px-2 ${scheduleSessionClass(
            status
          )}`}
        >
          <span className="rounded font-medium tabular-nums @min-[40rem]/calendar:bg-background/70 @min-[40rem]/calendar:px-1.5 @min-[40rem]/calendar:py-0.5">
            {time}
          </span>
          <span className="hidden max-w-full min-w-0 truncate @min-[40rem]/calendar:block">
            {participantName}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-4">
        <PopoverHeader>
          <PopoverTitle>{participantName}</PopoverTitle>
          <PopoverDescription>
            Session #{session.session_number}
          </PopoverDescription>
        </PopoverHeader>
        <div className="grid gap-2 text-sm">
          <ScheduleSessionDetail
            label="Date"
            value={scheduleShortDate.format(new Date(session.starts_at))}
          />
          <ScheduleSessionDetail
            label="Time"
            value={formatScheduleSessionRange(
              session.starts_at,
              session.ends_at
            )}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Status</span>
            <StatusBadge status={status} showDot />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Feedback</span>
            <StatusBadge status={feedback?.status ?? "not sent"} showDot>
              {feedback?.status ?? "not sent"}
            </StatusBadge>
          </div>
        </div>
        <Button asChild className="mt-2 w-full">
          <Link href={`/schedule/sessions/${session.id}`}>Open detail</Link>
        </Button>
      </PopoverContent>
    </Popover>
  )
}

type ScheduleSessionDetailProps = {
  label: string
  value: string
}

function ScheduleSessionDetail({ label, value }: ScheduleSessionDetailProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}
