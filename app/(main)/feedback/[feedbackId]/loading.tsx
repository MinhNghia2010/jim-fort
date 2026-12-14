import {
  SkeletonCardHeader,
  SkeletonInfoCard,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { SkeletonLine } from "@/components/loading/Skeleton"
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
        <div className="grid gap-4">
          {[0, 1].map((index) => (
            <Card key={index}>
              <SkeletonCardHeader className="border-b pb-4" />
              <div className="grid gap-2 px-5">
                <SkeletonLine className="w-1/4" />
                <SkeletonLine className="w-full" />
                <SkeletonLine className="w-2/3" />
              </div>
            </Card>
          ))}
        </div>
        <div className="grid gap-4">
          <SkeletonInfoCard count={2} />
          <SkeletonInfoCard count={2} />
        </div>
      </div>
    </SkeletonPage>
  )
}
