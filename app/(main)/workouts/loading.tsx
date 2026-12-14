import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage label="Loading workouts" title="AI Workouts">
      <Card>
        <CardHeader>
          <SkeletonLine className="w-48" />
          <SkeletonLine className="w-3/4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-10 w-36 rounded-full" />
        </CardContent>
      </Card>
    </SkeletonPage>
  )
}
