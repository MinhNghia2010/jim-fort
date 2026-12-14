import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"

export default function Loading() {
  return (
    <SkeletonPage label="Loading page">
      <Skeleton className="h-32 w-full rounded-card" />
    </SkeletonPage>
  )
}
