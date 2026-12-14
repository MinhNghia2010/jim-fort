import {
  SkeletonCardHeader,
  SkeletonList,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage label="Loading trainer" back actions={1}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <SkeletonCardHeader description={false} />
          <SkeletonList rows={5} avatar={false} />
        </Card>
        <div className="grid min-w-0 gap-4">
          <Card>
            <div className="flex items-center gap-3 px-5">
              <Skeleton className="size-10 shrink-0" />
              <SkeletonCardHeader className="min-w-0 px-0" />
            </div>
            <Skeleton className="mx-5 h-10 w-44" />
          </Card>
          <Card>
            <SkeletonCardHeader description={false} />
            <SkeletonList rows={2} avatar={false} />
          </Card>
        </div>
      </div>
    </SkeletonPage>
  )
}
