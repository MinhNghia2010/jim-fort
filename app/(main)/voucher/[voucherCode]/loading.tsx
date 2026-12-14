"use client"

import {
  SkeletonCardHeader,
  SkeletonPage,
  SkeletonTableCard,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"
  return (
    <SkeletonPage
      label="Loading voucher"
      back
      eyebrow
      actions={owner ? 1 : 0}
      description="Voucher details, limits, dates, and redemption history."
    >
      <SkeletonTiles count={3} />
      <Card>
        <SkeletonCardHeader className="border-b pb-4" description={false} />
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-2xl border bg-muted/30 p-4">
            <SkeletonLine className="w-24" />
            <Skeleton className="h-8 w-40 rounded-lg" />
            <SkeletonLine className="w-20" />
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border p-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="flex justify-between gap-3">
                <SkeletonLine className="w-16" />
                <SkeletonLine className="w-24" />
              </div>
            ))}
            <Skeleton className="h-2" />
          </div>
        </CardContent>
      </Card>
      <SkeletonTableCard columns={4} tabs={false} filters="month" />
    </SkeletonPage>
  )
}
