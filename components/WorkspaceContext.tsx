"use client"

import { createContext, useContext, type ReactNode } from "react"

import type { Role } from "@/lib/routes"

export type Workspace = {
  role: Role
  facilityName?: string
}

const WorkspaceContext = createContext<Workspace | null>(null)

/** Shares the signed-in role with client components deep in a page. */
export function WorkspaceProvider({
  role,
  facilityName,
  children,
}: Workspace & { children: ReactNode }) {
  return (
    <WorkspaceContext value={{ role, facilityName }}>
      {children}
    </WorkspaceContext>
  )
}

export function useWorkspace() {
  return useContext(WorkspaceContext)
}
