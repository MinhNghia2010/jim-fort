import {
  SkeletonCardHeader,
  SkeletonInfoCard,
  SkeletonList,
} from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"

export function FacilityPanelsSkeleton({ room = false }: { room?: boolean }) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <Card>
        <SkeletonCardHeader actions={1} />
        {!room && (
          <div className="px-5">
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        <SkeletonList rows={room ? 4 : 6} avatar={!room} />
      </Card>
      <div className="grid min-w-0 gap-4">
        <Card>
          <SkeletonCardHeader />
          <div className="flex flex-wrap items-center justify-around gap-6 px-5">
            <Skeleton className="size-36 rounded-full" />
            <div className="grid gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-3 w-32" />
              ))}
            </div>
          </div>
        </Card>
        <SkeletonInfoCard count={room ? 4 : 5} />
      </div>
    </div>
  )
}
