"use client"

import { MessagesSkeleton } from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const member = useWorkspace()?.role === "member"
  return (
    <MessagesSkeleton
      trainer={false}
      selected={false}
      feedbackTitle={member ? "Facility feedback" : "Feedback"}
    />
  )
}
