import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
export default function Loading() {
  return (
    <SkeletonPage label="Loading payments" title="Payments">
      <ClientRecordsSkeleton view="payments" />
    </SkeletonPage>
  )
}
