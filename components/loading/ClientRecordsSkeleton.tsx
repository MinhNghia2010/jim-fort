import {
  SkeletonCardHeader,
  SkeletonFacts,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"

/** Trainers see the same responsive row layout for clients and their sessions. */
export function ClientRecordsSkeleton({
  sessions = false,
}: {
  sessions?: boolean
}) {
  return (
    <Card className="gap-0 py-0">
      <SkeletonCardHeader className="border-b py-4" description={!sessions} />
      <div className="divide-y">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="grid items-center gap-x-6 gap-y-4 p-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
          >
            <div className="grid gap-2">
              <SkeletonLine className="w-32" />
              {sessions ? (
                <SkeletonLine className="w-52" />
              ) : (
                <SkeletonFacts count={4} className="grid-cols-4" />
              )}
            </div>
            <SkeletonFacts
              count={2}
              className="grid-cols-2 lg:col-start-1 xl:col-start-auto"
            />
            <Skeleton className="h-11 w-36 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-auto" />
          </div>
        ))}
      </div>
    </Card>
  )
}
