"use client"

import { OverviewSkeleton } from "@/components/loading/OverviewSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const workspace = useWorkspace()
  return <OverviewSkeleton role={workspace?.role ?? "member"} />
}
