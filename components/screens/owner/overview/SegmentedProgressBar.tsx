"use client"

import { useState } from "react"
import type { FacilityDistributionItem } from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

interface SegmentedProgressBarProps {
  items: readonly FacilityDistributionItem[]
}

export function SegmentedProgressBar({ items }: SegmentedProgressBarProps) {
  const [active, select] = useState<number | null>(null)
  if (items.length === 0) {
    return (
      <div className="flex w-full items-center justify-center rounded-2xl bg-foreground/[0.03] px-3 py-4 text-xs text-muted-foreground">
        No room access data yet
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-9 w-full gap-1.5" aria-hidden="true">
        {items.map((item, index) => (
          <span
            key={item.label}
            onPointerEnter={() => select(index)}
            onPointerLeave={() => select(null)}
            onClick={() => select(index)}
            className={cn(
              "min-w-2 origin-left animate-grow-x cursor-pointer rounded-xl transition-opacity",
              item.colorClass
            )}
            style={{
              opacity: active === null || active === index ? 1 : 0.35,
              flexBasis: 0,
              flexGrow: Math.max(item.percentage, 1),
              animationDelay: `${200 + index * 80}ms`,
            }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => (
          <li key={item.label}>
            <button
              type="button"
              className="chart-key flex w-full min-w-0 items-center gap-2.5 text-[13px]"
              aria-pressed={index === active}
              title={item.label}
              onPointerEnter={() => select(index)}
              onPointerLeave={() => select(null)}
              onFocus={() => select(index)}
              onBlur={() => select(null)}
              onClick={() => select(index)}
              onKeyDown={(event) => {
                if (event.key === "Escape") select(null)
              }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rounded-[3px]",
                  item.colorClass
                )}
              />
              <span className="truncate">{item.label}</span>
              <span className="ml-auto font-semibold tabular-nums">
                {item.percentage}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
