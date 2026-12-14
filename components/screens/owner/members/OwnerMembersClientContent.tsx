"use client"

import { PageShell } from "@/components/PageShell"
import { MembersTable, type MembersTableProps } from "./MembersTable"

export function OwnerMembersClientContent(props: MembersTableProps) {
  return (
    <PageShell title="Members">
      <MembersTable {...props} />
    </PageShell>
  )
}
