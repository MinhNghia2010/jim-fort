"use client"

import { usePathname } from "next/navigation"

import { ClientRecordsSkeleton } from "@/components/loading/ClientRecordsSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { PeopleDirectorySkeleton } from "@/components/loading/PeopleDirectorySkeleton"
import { DirectoryFallback } from "@/components/loading/DirectoryFallback"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function PeopleLoading() {
  const pathname = usePathname()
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
  const staff = pathname === "/staffs"
  return (
    <DirectoryFallback
      key={pathname}
      label={staff ? "Loading staff" : "Loading members"}
    >
      <PeopleDirectorySkeleton staff={staff} />
    </DirectoryFallback>
  )
}
