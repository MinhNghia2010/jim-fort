"use client"

import { createContext, useContext, type ReactNode } from "react"

import type { Role } from "@/lib/routes"

export type Workspace = {
  role: Role
  facilityId?: string
}

const WorkspaceContext = createContext<Workspace | null>(null)

/** Shares the signed-in role with client components deep in a page. */
export function WorkspaceProvider({
  role,
  facilityId,
  children,
}: Workspace & { children: ReactNode }) {
  return (
    <WorkspaceContext value={{ role, facilityId }}>
      {children}
    </WorkspaceContext>
  )
}

export function useWorkspace() {
  return useContext(WorkspaceContext)
}
