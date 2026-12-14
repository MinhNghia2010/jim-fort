"use client"

import {
  SkeletonPage,
  SkeletonTableCard,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"

  return (
    <SkeletonPage
      label="Loading room"
      back="Back to facility"
      eyebrow
      actions={owner ? 2 : 1}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-3 w-52" />
      </div>
      <SkeletonTiles description={false} />
      <SkeletonTableCard columns={9} />
    </SkeletonPage>
  )
}
