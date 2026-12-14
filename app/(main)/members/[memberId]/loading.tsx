"use client"

import {
  SkeletonCardHeader,
  SkeletonInfoCard,
  SkeletonPage,
  SkeletonTableCard,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const role = useWorkspace()?.role
  return (
    <SkeletonPage
      label="Loading member"
      back={role === "pt" ? "Back to clients" : "Back to members"}
      eyebrow={role !== "manager"}
      description="Review contact details, subscription history, payments, and PT sessions."
      actions={role === "pt" ? 2 : role === "owner" ? 1 : 0}
    >
      <SkeletonTiles />
      <div className="grid items-start gap-4 xl:has-[>:nth-child(2)]:grid-cols-2">
        <SkeletonInfoCard avatar />
        {role === "owner" && (
          <Card>
            <SkeletonCardHeader />
            <Skeleton className="mx-5 h-10 w-32" />
          </Card>
        )}
      </div>
      <SkeletonTableCard
        rows={3}
        columns={6}
        tabs={false}
        filters={false}
        rowClassName="h-14"
      />
      <SkeletonTableCard
        rows={3}
        columns={5}
        tabs={false}
        filters={false}
        rowClassName="h-14"
      />
    </SkeletonPage>
  )
}
