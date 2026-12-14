"use client"

import { PageShell } from "@/components/PageShell"
import {
  StaffTable,
  type StaffTableRow,
} from "@/components/screens/owner/staffs/StaffTable"
interface OwnerStaffClientContentProps {
  staffs: StaffTableRow[]
  canAddStaff?: boolean
  canDeleteStaff?: boolean
}

export function OwnerStaffClientContent(props: OwnerStaffClientContentProps) {
  return (
    <PageShell title="Staffs">
      <StaffTable {...props} />
    </PageShell>
  )
}
