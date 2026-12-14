import {
  SkeletonCard,
  SkeletonCardHeader,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"

export function TrainerDetailsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="grid min-w-0 gap-1.5">
          <SkeletonLine className="h-2.5 w-20" />
          <SkeletonLine className={index % 2 ? "w-24" : "w-32"} />
        </div>
      ))}
    </div>
  )
}

export function TrainingPreferencesSkeleton({
  className,
}: {
  className?: string
}) {
  return (
    <SkeletonCard className={className}>
      <SkeletonCardHeader className="border-b pb-4" description={false} />
      <div className="@container grid gap-4 px-5">
        <div className="grid gap-4 @md:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="grid gap-1">
              <SkeletonLine className="h-2.5 w-24" lineClassName="h-4" />
              <SkeletonLine className={index % 2 ? "w-32" : "w-16"} />
            </div>
          ))}
        </div>
        <div className="grid gap-2 border-t pt-4">
          <SkeletonLine className="w-36" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-6 w-28" />
          </div>
        </div>
      </div>
    </SkeletonCard>
  )
}
