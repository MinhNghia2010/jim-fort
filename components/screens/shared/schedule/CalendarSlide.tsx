"use client"

import { useState, type ReactNode } from "react"

type Month = { month: string; children: ReactNode }

export function CalendarSlide({ month, children }: Month) {
  const [current, setCurrent] = useState({ month, children })
  const [outgoing, setOutgoing] = useState<Month | null>(null)

  // Retain the previous rows only while the two months travel together.
  if (current.month !== month || current.children !== children) {
    if (current.month !== month) setOutgoing(current)
    setCurrent({ month, children })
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
            {outgoing.children}
          </div>
        )}
        <div className="calendar-days" role="rowgroup">
          {children}
        </div>
      </div>
    </div>
  )
}
