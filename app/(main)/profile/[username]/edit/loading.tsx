import {
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading profile"
      title="Edit profile"
      description="Update your name and contact number."
      back="Back to profile"
    >
      <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <SkeletonCardHeader description={false} />
          <CardContent className="grid gap-4">
            <SkeletonField />
            <SkeletonField />
            <div className="flex gap-3 border-t pt-4">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-24" />
            </div>
          </CardContent>
        </Card>
        <Card className="gap-0">
          <SkeletonCardHeader description={false} />
          <CardContent className="divide-y">
            {[0, 1, 2].map((index) => (
              <div key={index} className="grid gap-1 py-2">
                <SkeletonLine className="w-24" />
                <SkeletonLine className="w-40" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </SkeletonPage>
  )
}
