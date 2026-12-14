import FacilityDetailSkeleton from "@/components/loading/FacilityDetailSkeleton"
import { getAccessibleFacilityIds } from "./data"
import { SkeletonPage, SkeletonTiles } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent } from "@/components/ui/card"

export default async function Loading() {
  const ids = await getAccessibleFacilityIds()
  if (ids.length === 1) return <FacilityDetailSkeleton />

  return (
    <SkeletonPage
      label="Loading facilities"
      title="Facilities"
      description="Find a gym location and review its rooms, equipment, staff, and members."
    >
      <SkeletonTiles description={[2]} />
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Location directory</h2>
        <Card className="py-0">
          <CardContent className="divide-y">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="grid items-center gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"
              >
                <div>
                  <SkeletonLine className="h-3.5 w-32" lineClassName="h-6" />
                  <SkeletonLine className="w-40 max-w-full" />
                  <SkeletonLine className="w-24" />
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[0, 1, 2, 3].map((metric) => (
                    <div key={metric}>
                      <SkeletonLine className="w-16" />
                      <SkeletonLine className="w-5" />
                    </div>
                  ))}
                </div>
                <Skeleton className="h-10 w-32" />
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </SkeletonPage>
  )
}
