import { SkeletonCard } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { managerOverviewRequestPreviewLimit } from "@/lib/features/manager/overview/constants"
import { cn } from "@/lib/utils"

/** ManagerMembershipRecordRow is shared by requests, subscriptions and the overview queue. */
export function ManagerRecordsSkeleton({
  grouped = false,
  preview = false,
}: {
  grouped?: boolean
  preview?: boolean
}) {
  const rows = preview ? managerOverviewRequestPreviewLimit : 6

  return (
    <SkeletonCard className="@container gap-0 py-0">
      <div
        className={cn(
          "flex gap-3 border-b p-5 sm:px-6",
          preview
            ? "flex-wrap items-start justify-between"
            : "flex-col sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="grid gap-1">
          <SkeletonLine className="h-3.5 w-32" />
          <SkeletonLine className="h-2.5 w-24" />
        </div>
        <Skeleton className={preview ? "h-8 w-32" : "h-10 w-full sm:w-44"} />
      </div>
      {grouped ? (
        <div className="border-b bg-muted/40 px-4 py-2 sm:px-6">
          <SkeletonLine className="w-28" />
        </div>
      ) : null}
      <div className="divide-y">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 p-4 sm:px-6 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] @xl:items-center"
          >
            <div className="min-w-0">
              <SkeletonLine className={index % 2 ? "w-24" : "w-32"} />
              <SkeletonLine className="h-2.5 w-28" />
            </div>
            <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-2 @xl:col-span-1 @xl:col-start-2 @xl:row-start-1">
              <Skeleton className="h-6 w-24" />
              <SkeletonLine className={grouped ? "w-20" : "w-36"} />
              {grouped ? <SkeletonLine className="w-12" /> : null}
            </div>
            <Skeleton
              className={cn(
                "col-start-2 row-start-1 h-8 @xl:col-start-3",
                grouped ? "w-36" : "w-20"
              )}
            />
          </div>
        ))}
      </div>
    </SkeletonCard>
  )
}
