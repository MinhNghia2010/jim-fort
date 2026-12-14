"use client"

import {
  SkeletonPage,
  SkeletonTableCard,
} from "@/components/loading/PageSkeletons"
import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"

  return (
    <SkeletonPage
      label="Loading room equipment"
      description="Review room machines, status, identifiers, purchase details, and notes."
      back={<BreadcrumbSkeleton depth={4} />}
      title="Equipment"
      actions={owner ? 2 : 1}
    >
      <SkeletonTableCard columns={9} />
    </SkeletonPage>
  )
}
