"use client"

import { useSearchParams } from "next/navigation"

import { MessagesSkeleton } from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const selected = Boolean(useSearchParams().get("with"))
  return (
    <MessagesSkeleton
      trainer={useWorkspace()?.role === "pt"}
      selected={selected}
    />
  )
}
