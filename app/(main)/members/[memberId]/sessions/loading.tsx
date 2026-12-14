import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import { SkeletonPage, SkeletonTiles } from "@/components/loading/PageSkeletons"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading sessions"
      back="Back to clients"
      description="Training appointments and feedback for this client."
    >
      <SkeletonTiles description={false} />
      <ClientRecordsSkeleton sessions />
    </SkeletonPage>
  )
}
