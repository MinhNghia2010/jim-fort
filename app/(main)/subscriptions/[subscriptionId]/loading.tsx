"use client"

import {
  SkeletonCardHeader,
  SkeletonFacts,
  SkeletonInfoCard,
  SkeletonList,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const manager = useWorkspace()?.role === "manager"
  return (
    <SkeletonPage
      label="Loading subscription"
      back={manager ? "Subscriptions" : true}
    >
      {manager ? (
        <>
          <SkeletonTiles description={[2]} />
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.5fr)]">
            <div className="grid gap-4">
              <SkeletonInfoCard count={6} />
              <Card>
                <SkeletonCardHeader />
                <SkeletonList rows={2} avatar={false} />
              </Card>
            </div>
            <div className="grid gap-4">
              <SkeletonInfoCard count={2} />
              <SkeletonInfoCard count={2} />
            </div>
          </div>
        </>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader className="flex items-center justify-between gap-2 border-b">
              <SkeletonLine className="h-4 w-32" lineClassName="h-7" />
              <Skeleton className="h-6 w-20" />
            </CardHeader>
            <SkeletonFacts count={2} className="grid-cols-2 px-5" />
          </Card>
          <Card>
            <SkeletonCardHeader description={false} />
            <CardContent className="grid gap-3">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="flex justify-between last:border-t last:pt-3"
                >
                  <SkeletonLine className="w-20" />
                  <SkeletonLine className="w-14" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </SkeletonPage>
  )
}
