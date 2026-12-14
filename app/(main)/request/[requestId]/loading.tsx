"use client"

import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import {
  TrainerDetailsSkeleton,
  TrainingPreferencesSkeleton,
} from "@/components/loading/ScheduleSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

function RequestRows({ trainer = false }: { trainer?: boolean }) {
  return (
    <SkeletonCard className="gap-0 divide-y py-0">
      <SkeletonCardHeader className="py-4" description={trainer} />
      {Array.from({ length: trainer ? 3 : 1 }, (_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-2 px-4 py-3"
        >
          <SkeletonLine className="w-24" />
          {trainer ? (
            <SkeletonLine className="w-20" />
          ) : (
            <Skeleton className="h-6 w-24" />
          )}
        </div>
      ))}
    </SkeletonCard>
  )
}

export default function Loading() {
  const trainer = useWorkspace()?.role === "pt"

  if (trainer) {
    return (
      <SkeletonPage
        label="Loading request"
        back="Back to requests"
        description="Review the proposed training schedule and the member’s response."
      >
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <SkeletonCard>
            <SkeletonCardHeader className="border-b pb-4" />
            <div className="grid gap-5 px-5">
              <TrainerDetailsSkeleton />
              {[0, 1].map((index) => (
                <div key={index} className="grid gap-1.5 border-t pt-4">
                  <SkeletonLine className="w-24" />
                  <SkeletonLine className="w-3/4" lineClassName="h-6" />
                </div>
              ))}
            </div>
          </SkeletonCard>
          <RequestRows trainer />
        </div>
      </SkeletonPage>
    )
  }

  return (
    <SkeletonPage label="Loading request" back="Requests">
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,0.55fr)]">
        <SkeletonCard className="xl:col-start-2 xl:row-start-1">
          <div className="flex items-center justify-between border-b px-5 pb-4">
            <SkeletonLine className="w-20" />
            <Skeleton className="h-6 w-28" />
          </div>
          <div className="px-5">
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-2/3" />
            <Skeleton className="mt-3 h-10 w-40" />
          </div>
        </SkeletonCard>
        <div className="grid min-w-0 gap-4 xl:col-start-1 xl:row-start-1">
          <TrainingPreferencesSkeleton />
          <RequestRows />
        </div>
      </div>
    </SkeletonPage>
  )
}
