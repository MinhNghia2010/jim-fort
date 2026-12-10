import type { ReactNode } from "react"

import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { SectionTabs } from "@/components/SectionTabs"
import { cn } from "@/lib/utils"

// Cycled through so rows of placeholders don't look stamped out.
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

interface SkeletonPageProps {
  label: string
  back?: boolean
  actions?: number
  children: ReactNode
}

/**
 * Loading state of a whole page, laid out like PageShell so nothing jumps
 * when the real page arrives. The section tabs are the real ones: they stay
 * put while you move between the pages they link.
 */
export function SkeletonPage({
  label,
  back = false,
  actions = 0,
  children,
}: SkeletonPageProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex w-full min-w-0 flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-6"
    >
      <span className="sr-only">{label}</span>
      <header className="flex flex-col gap-3">
        {back ? <Skeleton className="delayed-reveal h-8 w-24" /> : null}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="delayed-reveal flex w-full min-w-0 flex-col gap-1.5 sm:w-auto">
            <div className="flex h-[2.1rem] items-center sm:h-[2.47rem]">
              <Skeleton className="h-[1.6rem] w-48 rounded-xl sm:h-[1.9rem] sm:w-60" />
            </div>
            <SkeletonLine className="w-72 max-w-full" />
          </div>
          <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center gap-2 empty:hidden sm:justify-end">
            <SectionTabs />
            {Array.from({ length: actions }, (_, index) => (
              <Skeleton
                key={index}
                className={cn(
                  "delayed-reveal h-10",
                  index === actions - 1 ? "w-32" : "w-28"
                )}
              />
            ))}
          </div>
        </div>
      </header>
      <div className="delayed-reveal flex min-w-0 flex-col gap-4 md:gap-5">
        {children}
      </div>
    </div>
  )
}

function SkeletonCard({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-4 overflow-hidden rounded-card bg-card py-5 text-card-foreground shadow-card",
        className
      )}
    >
      {children}
    </div>
  )
}

function SkeletonCardHeader({
  actions = 0,
  className,
}: {
  actions?: number
  className?: string
}) {
  return (
    <div
      className={cn("flex items-start justify-between gap-4 px-5", className)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <SkeletonLine className="h-3.5 w-36" lineClassName="h-6" />
        <SkeletonLine className="h-2.5 w-52 max-w-full" />
      </div>
      {actions ? (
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
      ) : null}
    </div>
  )
}

/** Headline tiles; the first is the dark lead tile, as on the real pages. */
export function SkeletonTiles({ count = 4 }: { count?: number }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 md:gap-4",
        count === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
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
          <SkeletonLine className="h-2.5 w-24" lineClassName="h-[1.15rem]" />
          <Skeleton className="h-7 w-20 rounded-lg" />
          <SkeletonLine className="h-2.5 w-28 max-w-full" lineClassName="h-4" />
        </div>
      ))}
    </div>
  )
}

function SkeletonList({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col divide-y px-5">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-3">
          <Skeleton className="size-10 shrink-0" />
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

interface SkeletonTableCardProps {
  rows?: number
  columns?: number
  toolbar?: boolean
  actions?: number
}

/** A table card: header, status tabs and search, rows, pagination. */
export function SkeletonTableCard({
  rows = 8,
  columns = 5,
  toolbar = true,
  actions = 2,
}: SkeletonTableCardProps) {
  const others = Array.from({ length: columns - 1 }, (_, index) => index + 1)

  return (
    <div className="overflow-hidden rounded-card bg-card text-card-foreground shadow-card">
      <SkeletonCardHeader actions={actions} className="border-b py-4" />
      {toolbar ? (
        <>
          <div className="flex gap-2 overflow-hidden border-b px-4 py-2.5">
            {["w-14", "w-20", "w-16", "w-20"].map((width, index) => (
              <Skeleton key={index} className={cn("h-8 shrink-0", width)} />
            ))}
          </div>
          <div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
            <Skeleton className="h-10 w-full lg:w-96" />
            <Skeleton className="h-10 w-full lg:w-44" />
          </div>
        </>
      ) : null}
      <div className="flex h-12 items-center gap-6 border-b px-6">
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
          <div key={row} className="flex h-[3.75rem] items-center gap-6 px-6">
            <div className="flex min-w-0 flex-[1.6] basis-0 items-center gap-3">
              <Skeleton className="size-9 shrink-0" />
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
      <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
        <Skeleton className="h-2.5 w-36" />
        <div className="flex gap-1.5">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="size-8" />
          ))}
        </div>
      </div>
    </div>
  )
}

/** List pages: headline tiles above a table. */
export function TablePageSkeleton({
  label,
  tiles = 4,
  back = false,
  rows = 8,
}: {
  label: string
  tiles?: number
  back?: boolean
  rows?: number
}) {
  return (
    <SkeletonPage label={label} back={back}>
      {tiles ? <SkeletonTiles count={tiles} /> : null}
      <SkeletonTableCard rows={rows} />
    </SkeletonPage>
  )
}

const barHeights = ["h-[45%]", "h-[72%]", "h-[56%]", "h-[88%]", "h-[64%]"]

export function OverviewSkeleton() {
  return (
    <SkeletonPage label="Loading overview" actions={2}>
      <SkeletonTiles />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,2fr)]">
        <SkeletonCard>
          <SkeletonCardHeader />
          <div className="flex flex-col items-center gap-4 px-5">
            <Skeleton className="size-40">
              <div className="absolute inset-5 rounded-full bg-card" />
            </Skeleton>
            <div className="flex gap-4">
              <SkeletonLine className="w-16" />
              <SkeletonLine className="w-20" />
            </div>
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader actions={1} />
          <div className="flex h-56 items-end gap-3 px-5 sm:gap-5">
            {barHeights.map((height, index) => (
              <Skeleton
                key={index}
                className={cn("flex-1 rounded-t-2xl rounded-b-md", height)}
              />
            ))}
          </div>
        </SkeletonCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SkeletonCard>
          <SkeletonCardHeader actions={1} />
          <SkeletonList rows={4} />
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader />
          <div className="flex flex-col gap-4 px-5 pb-1">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="flex flex-col gap-2">
                <div className="flex justify-between">
                  <SkeletonLine className={widthAt(index)} />
                  <SkeletonLine className="w-10" />
                </div>
                <Skeleton className="h-2 w-full" />
              </div>
            ))}
          </div>
        </SkeletonCard>
      </div>
    </SkeletonPage>
  )
}

/** A record's page: summary tiles, its details, then related records. */
export function DetailSkeleton({
  label,
  tiles = true,
}: {
  label: string
  tiles?: boolean
}) {
  return (
    <SkeletonPage label={label} back actions={1}>
      {tiles ? <SkeletonTiles /> : null}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SkeletonCard>
          <div className="flex items-center gap-4 px-5">
            <Skeleton className="size-16 shrink-0" />
            <div className="flex min-w-0 flex-col gap-1">
              <SkeletonLine
                className="h-4 w-40 max-w-full"
                lineClassName="h-7"
              />
              <SkeletonLine className="w-28" />
            </div>
          </div>
          <div className="grid gap-4 px-5 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex flex-col gap-1">
                <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
                <SkeletonLine className={widthAt(index + 2)} />
              </div>
            ))}
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader />
          <SkeletonList rows={3} />
        </SkeletonCard>
      </div>
      <SkeletonTableCard rows={4} toolbar={false} actions={0} />
    </SkeletonPage>
  )
}

function SkeletonField({ tall = false }: { tall?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLine className="h-2.5 w-24" lineClassName="h-4" />
      <Skeleton
        className={tall ? "h-24 w-full rounded-[1rem]" : "h-10 w-full"}
      />
    </div>
  )
}

/** Create and edit pages. `aside` adds the live preview column. */
export function FormSkeleton({
  label,
  aside = false,
}: {
  label: string
  aside?: boolean
}) {
  return (
    <SkeletonPage label={label} back>
      <div
        className={cn(
          "grid items-start gap-6",
          aside ? "lg:grid-cols-[minmax(0,1fr)_23rem]" : "max-w-3xl"
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <SkeletonCard>
            <SkeletonCardHeader />
            <div className="flex flex-col gap-5 px-5">
              <SkeletonField />
              <div className="grid gap-4 sm:grid-cols-2">
                <SkeletonField />
                <SkeletonField />
              </div>
              <SkeletonField tall />
            </div>
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonCardHeader />
            <div className="grid gap-4 px-5 sm:grid-cols-2">
              <SkeletonField />
              <SkeletonField />
              <SkeletonField />
              <SkeletonField />
            </div>
          </SkeletonCard>
          <div className="flex justify-end gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        {aside ? (
          <SkeletonCard>
            <SkeletonCardHeader />
            <div className="flex flex-col gap-3 px-5">
              <Skeleton className="h-36 w-full rounded-2xl" />
              <SkeletonLine className="w-40" />
              <SkeletonLine className="w-28" />
            </div>
          </SkeletonCard>
        ) : null}
      </div>
    </SkeletonPage>
  )
}

// [row, day] cells that hold a session in the placeholder week.
const scheduleEvents = new Set(["0-1", "1-3", "2-5", "3-2", "4-6", "5-4"])

export function ScheduleSkeleton() {
  return (
    <SkeletonPage label="Loading schedule">
      <SkeletonTiles />
      <SkeletonCard>
        <div className="flex flex-col gap-3 px-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <SkeletonLine className="h-3.5 w-36" lineClassName="h-6" />
            <SkeletonLine className="h-2.5 w-52 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="size-9" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="size-9" />
          </div>
        </div>
        <div className="px-5">
          <div className="overflow-hidden rounded-2xl border">
            <div className="grid min-w-[40rem] grid-cols-[4.5rem_repeat(7,minmax(0,1fr))] border-b bg-muted/60">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="px-3 py-3">
                  {index ? <Skeleton className="h-3 w-10" /> : null}
                </div>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, row) => (
              <div
                key={row}
                className="grid h-16 min-w-[40rem] grid-cols-[4.5rem_repeat(7,minmax(0,1fr))] border-b last:border-b-0"
              >
                <div className="px-3 py-3">
                  <Skeleton className="h-2.5 w-10" />
                </div>
                {Array.from({ length: 7 }, (_, day) => (
                  <div key={day} className="border-l p-1.5">
                    {scheduleEvents.has(`${row}-${day}`) ? (
                      <Skeleton className="h-full w-full rounded-xl" />
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </SkeletonCard>
    </SkeletonPage>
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

export function MessagesSkeleton() {
  return (
    <SkeletonPage label="Loading messages">
      <section className="grid h-[calc(100svh-19.5rem)] min-h-[26rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-card bg-card text-card-foreground shadow-card md:h-[calc(100svh-15.5rem)] md:min-h-[34rem] lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col border-border/70 lg:border-r">
          <div className="flex flex-col gap-3 border-b border-border/70 p-4">
            <div className="flex items-center justify-between">
              <SkeletonLine className="h-3.5 w-16" lineClassName="h-6" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="flex flex-col gap-1 overflow-hidden p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="size-11 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <SkeletonLine className={cn("h-3", widthAt(index + 4))} />
                  <SkeletonLine className="h-2.5 w-full max-w-48" />
                </div>
                <Skeleton className="h-2.5 w-8 shrink-0" />
              </div>
            ))}
          </div>
        </div>
        <div className="hidden min-h-0 flex-col lg:flex">
          <div className="flex items-center gap-3 border-b border-border/70 px-5 py-3.5">
            <Skeleton className="size-10 shrink-0" />
            <div className="flex flex-col gap-1">
              <SkeletonLine className="h-3 w-28" />
              <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-end px-6 py-4">
            <ThreadSkeleton />
          </div>
          <div className="flex items-center gap-2 border-t border-border/70 p-3">
            <Skeleton className="h-11 flex-1" />
            <Skeleton className="size-11 shrink-0" />
          </div>
        </div>
      </section>
    </SkeletonPage>
  )
}

export function ProfileSkeleton() {
  return (
    <SkeletonPage label="Loading profile" actions={1}>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <SkeletonCard className="gap-0">
          <div className="flex items-center gap-4 border-b px-5 pb-5">
            <Skeleton className="size-14 shrink-0" />
            <div className="flex min-w-0 flex-col gap-1">
              <SkeletonLine
                className="h-4 w-40 max-w-full"
                lineClassName="h-7"
              />
              <SkeletonLine className="w-24" />
            </div>
          </div>
          <div className="flex flex-col divide-y px-5">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4"
              >
                <SkeletonLine className="h-2.5 w-20" />
                <SkeletonLine className={widthAt(index + 1)} />
              </div>
            ))}
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader />
          <SkeletonList rows={3} />
        </SkeletonCard>
      </div>
    </SkeletonPage>
  )
}

/** Cards of people, e.g. the trainers at each facility. */
export function PeopleCardsSkeleton({ label }: { label: string }) {
  return (
    <SkeletonPage label={label}>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {[0, 1].map((card) => (
          <SkeletonCard key={card} className="gap-0 py-0">
            <SkeletonCardHeader className="border-b py-4" />
            <div className="flex flex-col divide-y px-5">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-center gap-4 py-4">
                  <Skeleton className="size-12 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <SkeletonLine
                      className={cn("h-3", widthAt(card + index + 4))}
                    />
                    <SkeletonLine
                      className="h-2.5 w-32 max-w-full"
                      lineClassName="h-4"
                    />
                  </div>
                  <Skeleton className="hidden h-9 w-24 shrink-0 sm:block" />
                </div>
              ))}
            </div>
          </SkeletonCard>
        ))}
      </div>
    </SkeletonPage>
  )
}
