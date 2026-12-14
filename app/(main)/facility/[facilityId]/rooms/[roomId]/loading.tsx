"use client"
import { SummaryTilesSkeleton } from "@/components/loading/SummaryTilesSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { FacilityPanelsSkeleton } from "@/components/loading/FacilityPanelsSkeleton"
import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"
  return (
    <SkeletonPage
      label="Loading room"
      back={<BreadcrumbSkeleton depth={3} />}
      actions={owner ? 2 : 1}
    >
      <SummaryTilesSkeleton
        labels={["Equipment", "Active", "Needs attention", "Purchase cost"]}
      />
      <FacilityPanelsSkeleton room />
    </SkeletonPage>
  )
}
