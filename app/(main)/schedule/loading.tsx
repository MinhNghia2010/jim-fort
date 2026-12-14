"use client"

import {
  SkeletonCard,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import {
  Skeleton,
  SkeletonLine,
  SkeletonText,
} from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"
import { scheduleWeekdays } from "@/lib/features/shared/schedule/utils"

// One placeholder session in each of the six calendar rows.
const sessionColumns = [1, 3, 5, 2, 6, 4]

export default function Loading() {
  const trainer = useWorkspace()?.role === "pt"

  return (
    <SkeletonPage
      label="Loading schedule"
      title="Schedule"
      description={
        trainer
          ? "See your training appointments and open a session to send feedback."
          : "Your personal training sessions."
      }
    >
      <SkeletonCard>
        <div className="flex flex-col gap-3 px-5 md:flex-row md:items-center md:justify-between">
          <div>
            <SkeletonLine
              className="h-3.5 w-32"
              lineClassName="h-[1lh] text-[15px] leading-snug"
            />
            <p className="text-[13px]">
              <SkeletonText>
                {trainer
                  ? "Select a session to view its details."
                  : "Open a session for details and any feedback from your trainer."}
              </SkeletonText>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-17" />
          </div>
        </div>
        <div className="@container/calendar px-1.5 sm:px-5">
          <div className="overflow-hidden rounded-2xl border">
            <div
              aria-hidden="true"
              className="grid grid-cols-7 border-b bg-muted/60 text-sm"
            >
              {scheduleWeekdays.map((day) => (
                <div
                  key={day}
                  className="py-2 text-center text-xs @min-[40rem]/calendar:p-3 @min-[40rem]/calendar:text-left @min-[40rem]/calendar:text-sm"
                >
                  {day}
                </div>
              ))}
            </div>
            {sessionColumns.map((column, week) => (
              <div
                key={week}
                className="grid grid-cols-7 divide-x border-b last:border-b-0"
              >
                {scheduleWeekdays.map((day, index) => (
                  <div
                    key={day}
                    className="min-h-20 min-w-0 bg-background p-0.5 @min-[40rem]/calendar:min-h-36 @min-[40rem]/calendar:p-2"
                  >
                    <SkeletonLine className="mx-auto h-2.5 w-4 @min-[40rem]/calendar:mx-0" />
                    {index === column ? (
                      <Skeleton className="mt-2 h-8 rounded-lg @min-[40rem]/calendar:h-13 @min-[60rem]/calendar:h-8" />
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </SkeletonCard>
      {trainer ? (
        <SkeletonTiles description={false} />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-y py-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <SkeletonLine key={index} className="w-24" />
          ))}
        </div>
      )}
    </SkeletonPage>
  )
}
