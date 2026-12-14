import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage label="Loading workouts" title="AI Workouts">
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <Card className="@container min-w-0">
          <CardHeader className="gap-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-2 w-full" />
            <SkeletonLine className="w-48" />
          </CardHeader>
          <CardContent className="grid gap-6">
            {[0, 1, 2].map((question) => (
              <div key={question} className="grid gap-3">
                <SkeletonLine className="w-44" />
                <div className="grid gap-2 @lg:grid-cols-3">
                  {[0, 1, 2].map((choice) => (
                    <Skeleton key={choice} className="h-12 rounded-xl" />
                  ))}
                </div>
              </div>
            ))}
            <Skeleton className="h-10 w-24 justify-self-end" />
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader>
            <SkeletonLine className="w-32" />
            <SkeletonLine className="w-56" />
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, day) => (
                <Skeleton key={day} className="h-12 rounded-xl" />
              ))}
            </div>
            <SkeletonLine className="w-48" />
          </CardContent>
        </Card>
      </div>
    </SkeletonPage>
  )
}
