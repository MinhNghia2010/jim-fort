import { SkeletonList, SkeletonPage } from "@/components/loading/PageSkeletons"
import { SkeletonLine } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading trainers"
      title="Trainers"
      description="Find personal trainers at the gyms where you’ve had a membership."
    >
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {[0, 1].map((index) => (
          <Card key={index} className="gap-0 py-0">
            <SkeletonLine
              className="h-4 w-48"
              lineClassName="h-[3.75rem] border-b px-5"
            />
            <SkeletonList rows={3} />
          </Card>
        ))}
      </div>
    </SkeletonPage>
  )
}
