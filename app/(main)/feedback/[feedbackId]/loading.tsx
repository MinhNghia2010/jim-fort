import {
  ThreadSkeleton,
  SkeletonInfoCard,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Card } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading feedback"
      back
      eyebrow
      description="Review the member feedback, facility context, and manager response."
    >
      <SkeletonTiles />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-h-96 p-5">
          <ThreadSkeleton />
        </Card>
        <div className="grid gap-4">
          <SkeletonInfoCard count={2} />
          <SkeletonInfoCard count={2} />
        </div>
      </div>
    </SkeletonPage>
  )
}
