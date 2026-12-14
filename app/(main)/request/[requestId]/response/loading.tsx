import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { TrainingPreferencesSkeleton } from "@/components/loading/ScheduleSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { subscriptionWeeklySlotIndexes } from "@/lib/features/shared/subscriptions/detail-utils"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading response form"
      title="Create PT setup response"
      back={<BreadcrumbSkeleton depth={3} />}
    >
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)]">
        <TrainingPreferencesSkeleton className="xl:col-start-2 xl:row-start-1" />
        <SkeletonCard className="xl:col-start-1 xl:row-start-1">
          <SkeletonCardHeader className="border-b pb-4" />
          <div className="@container grid gap-5 px-5">
            <div className="grid gap-4 @md:grid-cols-2">
              <SkeletonField />
              <SkeletonField />
            </div>
            <div className="grid gap-2 border-t pt-4">
              <SkeletonLine className="h-3.5 w-32" lineClassName="h-6" />
              <SkeletonLine className="w-3/4" />
              <div className="divide-y">
                {subscriptionWeeklySlotIndexes.map((day) => (
                  <div
                    key={day}
                    className="grid gap-2 py-3 @lg:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)] @lg:items-center @lg:gap-3"
                  >
                    <SkeletonLine className="w-20" />
                    <div className="grid gap-2 @2xs:grid-cols-2">
                      <Skeleton className="h-10" />
                      <Skeleton className="h-10" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <SkeletonField tall />
            <div className="border-t pt-4">
              <Skeleton className="h-10 w-36" />
            </div>
          </div>
        </SkeletonCard>
      </div>
    </SkeletonPage>
  )
}
