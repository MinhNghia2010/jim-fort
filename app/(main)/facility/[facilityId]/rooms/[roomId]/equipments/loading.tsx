"use client"

import {
  SkeletonPage,
  SkeletonTableCard,
} from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"

  return (
    <SkeletonPage
      label="Loading room equipment"
      description="Review room machines, status, identifiers, purchase details, and notes."
      back
      eyebrow
    >
      <SkeletonTableCard columns={9} actions={owner ? 1 : 0} />
    </SkeletonPage>
  )
}
