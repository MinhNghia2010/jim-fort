"use client"

import { useEffect, useState, type ReactNode } from "react"
import { PendingHeader } from "@/components/WorkspaceTitle"

export function DirectoryFallback({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1000)
    return () => window.clearTimeout(timer)
  }, [])

  if (!ready) {
    return (
      <div className="pt-4 md:pt-6" data-route-pending="">
        <span className="sr-only" role="status">
          {label}
        </span>
        <PendingHeader />
      </div>
    )
  }

  return <div className="directory-fallback">{children}</div>
}
