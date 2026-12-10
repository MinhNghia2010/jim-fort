"use client"

import type { ComponentProps } from "react"
import { ArrowUp, ChevronsUpDown } from "lucide-react"

import { TableHead } from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface SortOption<TValue extends string = string> {
  value: TValue
  label: string
}

interface SortableTableHeadProps<TValue extends string> extends Omit<
  ComponentProps<typeof TableHead>,
  "children" | "align"
> {
  label: string
  /** The table's current sort, which may belong to another column. */
  value: string
  /** This column's two directions; the first one is used on the first click. */
  options: readonly SortOption<TValue>[]
  onValueChange: (value: TValue) => void
  /** Right-align the header for numeric columns. */
  align?: "start" | "end"
}

/**
 * A column header that sorts on click and flips direction on the next click.
 * Sort values follow the `<column>_asc` / `<column>_desc` convention.
 */
export function SortableTableHead<TValue extends string>({
  label,
  value,
  options,
  onValueChange,
  align = "start",
  className,
  ...props
}: SortableTableHeadProps<TValue>) {
  const active = options.some((option) => option.value === value)
  const direction = active
    ? value.endsWith("_asc")
      ? "ascending"
      : "descending"
    : undefined
  const nextOption = active
    ? options.find((option) => option.value !== value)
    : options[0]

  return (
    <TableHead
      aria-sort={direction ?? "none"}
      className={cn(align === "end" && "text-right", className)}
      {...props}
    >
      <button
        type="button"
        onClick={() => nextOption && onValueChange(nextOption.value)}
        className={cn(
          "group/sort inline-flex h-8 items-center gap-1.5 rounded-full px-2 font-medium whitespace-nowrap transition-[background-color,color] duration-200 outline-none hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40",
          align === "end" ? "-mr-2" : "-ml-2",
          active ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {label}
        {active ? (
          <ArrowUp
            aria-hidden="true"
            className={cn(
              "size-3.5 transition-transform duration-300 ease-out-quart",
              direction === "descending" && "rotate-180"
            )}
          />
        ) : (
          <ChevronsUpDown
            aria-hidden="true"
            className="size-3.5 opacity-0 transition-opacity duration-200 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60"
          />
        )}
        {nextOption ? (
          <span className="sr-only">, sort {nextOption.label}</span>
        ) : null}
      </button>
    </TableHead>
  )
}
