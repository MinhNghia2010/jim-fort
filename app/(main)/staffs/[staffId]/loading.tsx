import {
  SkeletonCardHeader,
  SkeletonFacts,
  SkeletonInfoCard,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Card } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading staff member"
      back="Back to staff"
      eyebrow
      actions={1}
      description="Review staff contact, role, facility assignment, and notes."
    >
      <SkeletonTiles />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SkeletonInfoCard avatar count={6} />
        <Card>
          <SkeletonCardHeader />
          <SkeletonFacts className="px-5" count={3} />
        </Card>
      </div>
    </SkeletonPage>
  )
}
