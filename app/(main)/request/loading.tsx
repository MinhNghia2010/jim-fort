"use client"

import { ManagerRecordsSkeleton } from "@/components/loading/ManagerRecordsSkeleton"
import {
  SkeletonCard,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const trainer = useWorkspace()?.role === "pt"

  if (!trainer) {
    return (
      <SkeletonPage
        label="Loading requests"
        title="Requests"
        description="Review subscriptions waiting for payment or a trainer assignment."
      >
        <SkeletonTiles count={2} description={false} />
        <ManagerRecordsSkeleton />
      </SkeletonPage>
    )
  }

  return (
    <SkeletonPage
      label="Loading assignment requests"
      title="Assignment requests"
      description="Review proposed training schedules and track member decisions."
    >
      <SkeletonCard className="gap-0 divide-y py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <SkeletonLine className="w-20" />
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <SkeletonLine className="w-20" />
            <Skeleton className="h-10 w-full sm:w-44" />
          </div>
        </div>
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="grid items-center gap-x-5 gap-y-3 p-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto]"
          >
            <div className="grid gap-0.5">
              <SkeletonLine className={index % 2 ? "w-24" : "w-32"} />
              <SkeletonLine className="w-20" />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-3 lg:col-start-1 xl:col-start-auto">
              {["w-28", "w-24", "w-20"].map((width) => (
                <div key={width} className="grid gap-1">
                  <SkeletonLine className="h-2.5 w-14" lineClassName="h-4" />
                  <SkeletonLine className={width} />
                </div>
              ))}
            </div>
            <Skeleton className="h-11 w-36 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-auto" />
          </div>
        ))}
      </SkeletonCard>
    </SkeletonPage>
  )
}
