import { SkeletonPage, SkeletonTiles } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading payments"
      title="Payments"
      description="Find payment records for your memberships."
    >
      <SkeletonTiles count={2} description={false} />
      <Card className="gap-0 py-0">
        <SkeletonLine className="h-4 w-36" lineClassName="h-[3.75rem] px-5" />
        <div className="flex flex-col gap-2 border-y px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <SkeletonLine className="w-28" />
          <Skeleton className="h-10 w-full sm:w-44" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_6rem_auto] sm:gap-x-5"
            >
              <div className="grid gap-1">
                <SkeletonLine className="w-20" />
                <SkeletonLine className="h-2.5 w-40" lineClassName="h-4" />
              </div>
              <Skeleton className="h-6 w-16" />
              <Skeleton className="col-span-full h-8 w-28 sm:col-span-1" />
            </div>
          ))}
        </div>
      </Card>
    </SkeletonPage>
  )
}
