import type { FacilityDistributionItem } from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

interface SegmentedProgressBarProps {
  items: readonly FacilityDistributionItem[]
}

export function SegmentedProgressBar({ items }: SegmentedProgressBarProps) {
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
            className={cn(
              "min-w-2 origin-left animate-grow-x rounded-xl",
              item.colorClass
            )}
            style={{
              flexBasis: 0,
              flexGrow: Math.max(item.percentage, 1),
              animationDelay: `${200 + index * 80}ms`,
            }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.label}
            className="flex min-w-0 items-center gap-2.5 text-[13px]"
          >
            <span
              aria-hidden="true"
              className={cn("size-2.5 shrink-0 rounded-[3px]", item.colorClass)}
            />
            <span className="truncate">{item.label}</span>
            <span className="ml-auto font-semibold tabular-nums">
              {item.percentage}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
