"use client"

import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { TrainerDetailsSkeleton } from "@/components/loading/ScheduleSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const trainer = useWorkspace()?.role === "pt"

  if (trainer) {
    return (
      <SkeletonPage
        label="Loading session"
        back="Back to schedule"
        description="Review the appointment and share feedback with the member."
      >
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <SkeletonCard>
            <SkeletonCardHeader className="border-b pb-4" />
            <div className="px-5">
              <TrainerDetailsSkeleton />
            </div>
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonCardHeader className="border-b pb-4" />
            <div className="grid gap-5 px-5">
              <div>
                <div className="max-w-24">
                  <SkeletonField />
                </div>
                <SkeletonLine className="w-44" lineClassName="mt-2 h-5" />
              </div>
              <SkeletonField tall />
              <SkeletonField tall />
              <Skeleton className="h-11 w-full sm:w-36" />
            </div>
          </SkeletonCard>
        </div>
      </SkeletonPage>
    )
  }

  return (
    <SkeletonPage label="Loading session" back>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <SkeletonCard>
          <div className="flex items-center justify-between gap-2 border-b px-5 pb-4">
            <SkeletonLine className="h-4 w-32" lineClassName="h-7" />
            <Skeleton className="h-6 w-24" />
          </div>
          <div className="grid grid-cols-2 gap-4 px-5">
            <div className="col-span-full">
              <SkeletonLine className="h-2.5 w-20" lineClassName="h-4" />
              <SkeletonLine className="w-52" />
              <SkeletonLine className="w-32" />
            </div>
            {[0, 1].map((index) => (
              <div key={index}>
                <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
                <SkeletonLine className="w-24" />
                {index === 0 ? <SkeletonLine className="w-20" /> : null}
              </div>
            ))}
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader />
          <div className="px-5">
            <SkeletonLine className="w-3/4" />
            <SkeletonLine className="w-1/2" />
          </div>
        </SkeletonCard>
      </div>
    </SkeletonPage>
  )
}
