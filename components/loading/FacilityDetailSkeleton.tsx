import { SkeletonPage, SkeletonTiles } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { FacilityDirectoryLink } from "@/components/screens/owner/facility/FacilityDirectoryLink"

export default async function FacilityDetailSkeleton() {
  const owner = (await getAuthenticatedRole()) === "owner"

  return (
    <SkeletonPage
      label="Loading facility"
      back={<FacilityDirectoryLink />}
      eyebrow
      actions={owner ? 1 : 0}
    >
      <SkeletonTiles
        labels={["Rooms", "Equipment", "Active staff", "Members"]}
        captions={[
          "Configured facility rooms",
          "00 active equipment records",
          "Staff currently active",
          "Active membership subscriptions",
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="gap-0 py-0">
          <CardHeader className="border-b py-4">
            <h2 className="text-lg font-semibold">Rooms</h2>
          </CardHeader>
          <CardContent className="divide-y">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4"
              >
                <div className="min-w-0 flex-1 basis-48">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                  <SkeletonLine className="w-64 max-w-full" />
                  <SkeletonLine className="w-40" lineClassName="mt-2 h-5" />
                  <SkeletonLine
                    className="h-2.5 w-32"
                    lineClassName="mt-1 h-4"
                  />
                </div>
                <Skeleton className="h-8 w-28" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="gap-0">
          <CardHeader>
            <CardTitle>Location details</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="grid gap-1 py-2.5">
                <SkeletonLine className="w-20" />
                <SkeletonLine className="w-40 max-w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </SkeletonPage>
  )
}
