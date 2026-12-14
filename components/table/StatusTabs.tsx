"use client"

import { cn } from "@/lib/utils"

export interface StatusTabOption<TValue extends string = string> {
  value: TValue
  label: string
  count: number
}

interface StatusTabsProps<TValue extends string> {
  label: string
  value: TValue
  options: readonly StatusTabOption<TValue>[]
  onValueChange: (value: TValue) => void
  className?: string
}

/** Status filter chips that show how many rows each status holds. */
export function StatusTabs<TValue extends string>({
  label,
  value,
  options,
  onValueChange,
  className,
}: StatusTabsProps<TValue>) {
  return (
    <div
      role="group"
      data-slot="status-tabs"
      aria-label={label}
      className={cn(
        "-mx-1 no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto px-1 py-0.5",
        className
      )}
    >
      {options.map((option) => {
        const selected = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "nearest",
              })
              onValueChange(option.value)
            }}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-full pr-2 pl-3.5 text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out-quart outline-none focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.97]",
              selected
                ? "bg-primary text-primary-foreground shadow-card"
                : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
            )}
          >
            {option.label}
            <span
              className={cn(
                "min-w-6 rounded-full px-1.5 py-1 text-center text-[11px] leading-none tabular-nums transition-colors duration-200",
                selected ? "bg-primary-foreground/20" : "bg-foreground/[0.06]"
              )}
            >
              {option.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Counts rows per status option, using the same matcher the filter uses. */
export function countByStatus<TRow, TValue extends string>(
  rows: readonly TRow[],
  options: readonly { value: TValue; label: string }[],
  matches: (row: TRow, value: TValue) => boolean
): StatusTabOption<TValue>[] {
  return options.map((option) => ({
    ...option,
    count: rows.filter((row) => matches(row, option.value)).length,
  }))
}
