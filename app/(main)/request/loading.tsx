"use client"
import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"
export default function Loading() {
  const trainer = useWorkspace()?.role === "pt"
  return (
    <SkeletonPage
      label="Loading requests"
      title={trainer ? "Assignment requests" : "Requests"}
      actions={trainer ? 0 : 1}
    >
      <ClientRecordsSkeleton view={trainer ? "assignments" : "requests"} />
    </SkeletonPage>
  )
}
