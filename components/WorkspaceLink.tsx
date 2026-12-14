"use client"

import Link, { useLinkStatus } from "next/link"
import type { ComponentProps } from "react"

// Next owns the lifetime of pending links, including interrupted navigation.
function PendingLink() {
  const { pending } = useLinkStatus()
  return pending ? <span hidden data-route-pending="link" /> : null
}

export default function WorkspaceLink({
  children,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <PendingLink />
    </Link>
  )
}
