"use client"
import {
  SkeletonPage,
  SkeletonInfoCard,
} from "@/components/loading/PageSkeletons"
import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const manager = useWorkspace()?.role === "manager"
  return (
    <SkeletonPage
      label="Loading equipment"
      back={<BreadcrumbSkeleton depth={5} />}
      actions={manager ? 2 : 1}
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid gap-4">
          <SkeletonInfoCard count={5} />
          <SkeletonInfoCard />
        </div>
        <div className="grid gap-4">
          <SkeletonInfoCard count={1} />
          <SkeletonInfoCard count={4} />
        </div>
      </div>
    </SkeletonPage>
  )
}
