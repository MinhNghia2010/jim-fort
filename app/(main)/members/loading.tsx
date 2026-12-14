"use client"

import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import {
  SkeletonPage,
  TablePageSkeleton,
} from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const role = useWorkspace()?.role
  if (role === "pt") {
    return (
      <SkeletonPage
        label="Loading clients"
        title="My clients"
        description="Review your clients’ appointments and feedback history."
      >
        <ClientRecordsSkeleton />
      </SkeletonPage>
    )
  }
  return (
    <TablePageSkeleton
      label="Loading members"
      title="Members"
      description="Manage and track all gym members."
      table={{ columns: 7, avatar: true, actions: role === "manager" ? 2 : 1 }}
    />
  )
}
