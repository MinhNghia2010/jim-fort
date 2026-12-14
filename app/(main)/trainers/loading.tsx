import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
export default function Loading() {
  return (
    <SkeletonPage label="Loading trainers" title="Trainers">
      <ClientRecordsSkeleton view="trainers" />
    </SkeletonPage>
  )
}
