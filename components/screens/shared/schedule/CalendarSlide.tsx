"use client"

import { useState, type ReactNode } from "react"

import { Badge } from "@/components/ui/badge"

// Only pass the grid data through Flight, not 42 copies of the cell markup.
// The server still renders the session popovers and computes the local YYYY-MM-DD.
type Day = { key: string; inMonth: boolean; sessions?: ReactNode[] }
type Month = { month: string; weeks: Day[][] }

export function CalendarSlide({ month, weeks }: Month) {
  const [current, setCurrent] = useState({ month, weeks })
  const [outgoing, setOutgoing] = useState<Month | null>(null)

  // Retain the previous rows only while the two months travel together.
  if (current.month !== month || current.weeks !== weeks) {
    if (current.month !== month) setOutgoing(current)
    setCurrent({ month, weeks })
  }

  const forward = outgoing && month > outgoing.month

  return (
    <div className="overflow-hidden" role="presentation">
      <div
        key={month}
        role="presentation"
        className="relative"
        data-calendar-slide={
          outgoing ? (forward ? "left" : "right") : undefined
        }
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setOutgoing(null)
        }}
      >
        {outgoing && (
          <div
            inert
            aria-hidden="true"
            className={`absolute top-0 w-full motion-reduce:hidden ${forward ? "right-full" : "left-full"}`}
          >
            <CalendarRows weeks={outgoing.weeks} />
          </div>
        )}
        <div className="calendar-days" role="rowgroup">
          <CalendarRows weeks={weeks} />
        </div>
      </div>
    </div>
  )
}

function CalendarRows({ weeks }: { weeks: Day[][] }) {
  return weeks.map((week) => (
    <div
      key={week[0]?.key}
      className="grid border-b last:border-b-0"
      role="row"
      style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
    >
      {week.map((day, index) => (
        <DayCell key={day.key} day={day} last={index === week.length - 1} />
      ))}
    </div>
  ))
}

function DayCell({ day, last }: { day: Day; last: boolean }) {
  return (
    <div
      className={`min-h-20 min-w-0 p-0.5 @min-[40rem]/calendar:min-h-36 @min-[40rem]/calendar:p-2 ${
        !last ? "border-r" : ""
      } ${day.inMonth ? "bg-background" : "bg-muted/20"}`}
      role="cell"
    >
      <div className="mb-1 flex items-center justify-center py-1 @min-[40rem]/calendar:mb-2 @min-[40rem]/calendar:justify-between @min-[40rem]/calendar:py-0">
        <span
          className={`text-sm ${
            day.inMonth ? "font-medium" : "text-muted-foreground"
          }`}
        >
          {day.key.slice(-2)}
        </span>
        {day.sessions?.length ? (
          <Badge
            className="hidden @min-[40rem]/calendar:inline-flex"
            variant="secondary"
          >
            {day.sessions.length}
          </Badge>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-1.5">{day.sessions}</div>
    </div>
  )
}
