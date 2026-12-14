"use client"

import {
  DirectoryFormSkeleton,
  StaffFields,
} from "@/components/loading/FormSkeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"
  return (
    <DirectoryFormSkeleton
      title="Add Staff"
      description={
        owner
          ? "Create a directory staff row, manager login account, or PT login account."
          : "Add a staff record to the staffs table for your managed facility."
      }
    >
      <StaffFields addFor={owner ? "owner" : "manager"} />
    </DirectoryFormSkeleton>
  )
}
