"use client"

import {
  SkeletonPage,
  SkeletonTableCard,
} from "@/components/loading/PageSkeletons"
import { SummaryTilesSkeleton } from "@/components/loading/SummaryTilesSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const manager = useWorkspace()?.role === "manager"
  return (
    <SkeletonPage
      label="Loading subscriptions"
      title="Subscriptions"
      actions={manager ? 1 : 0}
    >
      <SummaryTilesSkeleton
        labels={["Subscriptions", "Awaiting payment", "PT setup", "Expired"]}
      />
      <SkeletonTableCard
        columns={manager ? 6 : 5}
        filters="month"
        actions={manager ? 0 : 1}
        rowClassName="h-16"
      />
    </SkeletonPage>
  )
}
