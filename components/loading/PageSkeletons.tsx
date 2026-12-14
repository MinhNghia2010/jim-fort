import type { ComponentProps, ReactNode } from "react"

import { HistoryBackPlaceholder } from "@/components/HistoryBackButton"
import {
  Skeleton,
  SkeletonLine,
  SkeletonText,
} from "@/components/loading/Skeleton"
import { PageFrame } from "@/components/PageShell"
import { Card as SkeletonCard } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export { SkeletonCard }

const textWidths = [
  "w-24",
  "w-16",
  "w-20",
  "w-14",
  "w-28",
  "w-[4.5rem]",
] as const

function widthAt(index: number) {
  return textWidths[index % textWidths.length]
}

interface SkeletonHeading {
  label: string
  title?: string
  description?: string | false
  eyebrow?: boolean
  back?: ReactNode
  actions?: number
}

export function SkeletonPage({
  label,
  title,
  eyebrow,
  back,
  actions = 0,
  children,
}: SkeletonHeading & { children: ReactNode }) {
  return (
    <PageFrame
      loadingLabel={label}
      back={
        back === true || typeof back === "string" ? (
          <HistoryBackPlaceholder
            label={typeof back === "string" ? back : undefined}
          />
        ) : (
          back
        )
      }
      eyebrow={
        eyebrow && (
          <SkeletonLine
            className="h-2.5 w-28"
            lineClassName="h-[1lh] text-[13px]"
          />
        )
      }
      title={
        title ? (
          <SkeletonText>{title}</SkeletonText>
        ) : (
          <span aria-hidden="true" className="flex h-[1.05em] items-center">
            <span className="skeleton h-[0.75em] w-48 max-w-full rounded-xl sm:w-60" />
          </span>
        )
      }
      actions={
        actions > 0 &&
        Array.from({ length: actions }, (_, index) => (
          <Skeleton
            key={index}
            className={cn("h-10", index === actions - 1 ? "w-32" : "w-24")}
          />
        ))
      }
    >
      {children}
    </PageFrame>
  )
}

export function SkeletonCardHeader({
  actions = 0,
  description = true,
  className,
}: {
  actions?: number
  description?: boolean
  className?: string
}) {
  return (
    <div
      className={cn("flex items-start justify-between gap-4 px-5", className)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <SkeletonLine
          className="h-3.5 w-36"
          lineClassName="h-[1lh] text-[15px] leading-snug"
        />
        {description && (
          <SkeletonLine
            className="h-2.5 w-52 max-w-full"
            lineClassName="h-[1lh] text-[13px]"
          />
        )}
      </div>
      {actions > 0 && (
        <div className="flex shrink-0 gap-2">
          {Array.from({ length: actions }, (_, index) => (
            <Skeleton
              key={index}
              className={cn(
                "h-9",
                index === actions - 1 ? "w-28" : "hidden w-24 sm:block"
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/** Mirrors MetricStrip, including compact metrics without a caption. */
export function SkeletonTiles({
  count = 4,
  description = true,
  labels,
  captions,
}: {
  labels?: string[]
  captions?: string[]
  count?: number
  description?: boolean | number[]
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 md:gap-4",
        count === 3 && "lg:grid-cols-3",
        count >= 4 && "lg:grid-cols-4"
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn(
            "flex min-w-0 flex-col gap-2 rounded-card px-5 py-[1.125rem]",
            index === 0
              ? "bg-primary text-primary-foreground shadow-lift [--skeleton-sheen:color-mix(in_oklab,var(--primary-foreground)_14%,transparent)] [--skeleton-tone:14%]"
              : "bg-card text-card-foreground shadow-card"
          )}
        >
          {labels?.[index] ? (
            <div className="text-[13px] font-semibold">
              <SkeletonText>{labels[index]}</SkeletonText>
            </div>
          ) : (
            <SkeletonLine
              className="h-2.5 w-24"
              lineClassName="h-[1lh] text-[13px]"
            />
          )}
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-[1.6rem] w-20 max-w-full rounded-lg sm:h-7" />
            {captions?.[index] ? (
              <div className="text-xs leading-snug">
                <SkeletonText>{captions[index]}</SkeletonText>
              </div>
            ) : (
              (description === true ||
                (description && description.includes(index))) && (
                <SkeletonLine
                  className="h-2.5 w-28 max-w-full"
                  lineClassName="h-[1lh] text-xs leading-snug"
                />
              )
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonList({
  rows,
  avatar = true,
}: {
  rows: number
  avatar?: boolean
}) {
  return (
    <div className="flex flex-col divide-y px-5">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-3">
          {avatar && <Skeleton className="size-10 shrink-0" />}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <SkeletonLine className={cn("h-3", widthAt(index + 4))} />
            <SkeletonLine
              className="h-2.5 w-36 max-w-full"
              lineClassName="h-4"
            />
          </div>
          <Skeleton className="h-6 w-16 shrink-0" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonTabs({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex gap-2 overflow-hidden border-b px-4 py-3", className)}
    >
      {["w-16", "w-24", "w-28", "w-24"].map((width, index) => (
        <Skeleton key={index} className={cn("h-9 shrink-0", width)} />
      ))}
    </div>
  )
}

interface SkeletonTableCardProps {
  rows?: number
  columns?: number
  tabs?: boolean
  filters?: "standard" | "revenue" | "plans" | "vouchers" | "month" | false
  avatar?: boolean
  rowClassName?: string
  actions?: number
}

/** A table card: header, status tabs and search, rows, pagination. */
export function SkeletonTableCard({
  rows = 10,
  columns = 5,
  tabs = true,
  filters = "standard",
  avatar = false,
  rowClassName = "h-[4.5rem]",
  actions = 0,
}: SkeletonTableCardProps) {
  const others = Array.from({ length: columns - 1 }, (_, index) => index + 1)

  return (
    <SkeletonCard className="gap-0 py-0">
      {filters === "revenue" ? (
        <div className="grid gap-1 border-b px-5 py-4">
          <SkeletonLine
            className="h-3.5 w-56"
            lineClassName="h-[1lh] text-[15px] leading-snug"
          />
          <div className="text-[13px]">
            <SkeletonText>
              Paid membership payment records from the live subscription flow.
            </SkeletonText>
          </div>
        </div>
      ) : (
        <SkeletonCardHeader
          actions={actions}
          className={filters === "plans" ? "py-4" : "border-b py-4"}
        />
      )}
      {tabs && (
        <SkeletonTabs className={filters === "plans" ? "pt-0" : undefined} />
      )}
      {filters && (
        <div
          className={cn(
            "flex flex-col gap-3 border-b px-4 py-3",
            filters === "vouchers"
              ? "sm:flex-row sm:items-center sm:justify-between"
              : "lg:flex-row lg:items-center lg:justify-between",
            filters === "plans" && "gap-2"
          )}
        >
          {filters !== "month" && (
            <Skeleton
              className={cn(
                "h-10 w-full lg:w-96",
                filters === "plans" && "h-9 lg:w-80",
                filters === "vouchers" && "sm:w-72 lg:w-72"
              )}
            />
          )}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <Skeleton className="h-10 w-full sm:w-44" />
            {filters === "revenue" && <Skeleton className="h-9 w-24" />}
          </div>
        </div>
      )}
      {filters === "plans" && (
        <SkeletonLine className="w-48" lineClassName="h-8 px-4 lg:hidden" />
      )}
      <div
        className={cn(
          "flex items-center gap-6 border-b bg-muted/40 px-6",
          filters === "plans" ? "h-10" : "h-12"
        )}
      >
        <div className="min-w-0 flex-[1.6] basis-0">
          <Skeleton className="h-2.5 w-16" />
        </div>
        {others.map((column) => (
          <div
            key={column}
            className={cn(
              "min-w-0 flex-1 basis-0",
              column >= 2 && "hidden md:block"
            )}
          >
            <Skeleton className="h-2.5 w-14" />
          </div>
        ))}
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className={cn("flex items-center gap-6 px-6", rowClassName)}
          >
            <div className="flex min-w-0 flex-[1.6] basis-0 items-center gap-3">
              {avatar && <Skeleton className="size-10 shrink-0" />}
              <div className="flex min-w-0 flex-col gap-2">
                <Skeleton className={cn("h-3", widthAt(row + 4))} />
                <Skeleton className="h-2.5 w-32 max-w-full" />
              </div>
            </div>
            {others.map((column) => (
              <div
                key={column}
                className={cn(
                  "min-w-0 flex-1 basis-0",
                  column >= 2 && "hidden md:block"
                )}
              >
                <Skeleton
                  className={cn(
                    column === 2 ? "h-6 w-16" : "h-3",
                    column !== 2 && widthAt(row + column)
                  )}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      {filters !== "plans" && filters !== false && (
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <SkeletonLine className="h-2.5 w-36" />
          <div className="flex gap-1.5">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="size-8" />
            ))}
          </div>
        </div>
      )}
    </SkeletonCard>
  )
}

export function TablePageSkeleton({
  tiles = {},
  table,
  ...heading
}: SkeletonHeading & {
  tiles?: ComponentProps<typeof SkeletonTiles>
  table?: SkeletonTableCardProps
}) {
  return (
    <SkeletonPage {...heading}>
      <SkeletonTiles {...tiles} />
      <SkeletonTableCard {...table} />
    </SkeletonPage>
  )
}

export function SkeletonFacts({
  count,
  className,
}: {
  count: number
  className?: string
}) {
  return (
    <div className={cn("grid min-w-0 gap-4", className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-w-0 flex-col gap-1">
          <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
          <SkeletonLine className={widthAt(index + 2)} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonInfoCard({
  count = 4,
  avatar = false,
}: {
  count?: number
  avatar?: boolean
}) {
  return (
    <SkeletonCard>
      <div className="flex items-center gap-3 border-b px-5 pb-4">
        {avatar && <Skeleton className="size-12 shrink-0" />}
        <SkeletonCardHeader className="min-w-0 px-0" />
      </div>
      <SkeletonFacts count={count} className="px-5 sm:grid-cols-2" />
    </SkeletonCard>
  )
}

export function SkeletonField({ tall = false }: { tall?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLine className="h-2.5 w-24" lineClassName="h-4" />
      <Skeleton
        className={tall ? "h-20 w-full rounded-[1rem]" : "h-10 w-full"}
      />
    </div>
  )
}

const bubbles = [
  { mine: false, width: "w-56" },
  { mine: true, width: "w-44" },
  { mine: false, width: "w-64" },
  { mine: false, width: "w-40" },
  { mine: true, width: "w-52" },
] as const

/** Message bubbles waiting for a conversation to load. */
export function ThreadSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {bubbles.map((bubble, index) => (
        <Skeleton
          key={index}
          className={cn(
            "h-11 max-w-[80%] rounded-2xl",
            bubble.width,
            bubble.mine ? "self-end" : "self-start"
          )}
        />
      ))}
    </div>
  )
}

export function MessagesSkeleton({
  trainer,
  selected,
}: {
  trainer: boolean
  selected: boolean
}) {
  return (
    <SkeletonPage
      label="Loading messages"
      title="Messages"
      description={
        trainer
          ? "Chat with the members you train."
          : "Chat with your personal trainers."
      }
    >
      <section className="grid h-[calc(100svh-19.5rem)] min-h-[26rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-card bg-card text-card-foreground shadow-card md:h-[calc(100svh-15.5rem)] md:min-h-[34rem] lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div
          className={cn(
            "flex min-h-0 flex-col border-border/70 lg:border-r",
            selected && "max-lg:hidden"
          )}
        >
          <div className="flex flex-col gap-3 border-b border-border/70 p-4">
            <div className="flex items-center justify-between">
              <SkeletonLine className="h-3.5 w-16" lineClassName="h-6" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="flex flex-col overflow-hidden p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="size-10 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <SkeletonLine className={cn("h-3", widthAt(index + 4))} />
                  <SkeletonLine className="h-2.5 w-full max-w-48" />
                </div>
                <Skeleton className="h-2.5 w-8 shrink-0" />
              </div>
            ))}
          </div>
        </div>
        {selected ? (
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
              <Skeleton className="-ml-1 size-10 shrink-0 lg:hidden" />
              <Skeleton className="size-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <SkeletonLine className="h-3 w-28" />
                <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
              </div>
              <Skeleton className="h-8 w-20 shrink-0" />
            </div>
            <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden px-4 py-4 sm:px-6">
              <ThreadSkeleton />
            </div>
            <div className="flex items-center gap-2 border-t border-border/70 p-3">
              <Skeleton className="h-11 flex-1" />
              <Skeleton className="size-11 shrink-0" />
            </div>
          </div>
        ) : (
          <div className="hidden flex-col items-center justify-center gap-2 lg:flex">
            <Skeleton className="mb-2 size-11" />
            <SkeletonLine className="w-32" />
            <SkeletonLine className="h-2.5 w-72" />
          </div>
        )}
      </section>
    </SkeletonPage>
  )
}
