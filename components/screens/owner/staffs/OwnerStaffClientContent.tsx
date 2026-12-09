"use client"

import { useState } from "react"

import { PageShell } from "@/components/PageShell"
import { MetricStrip } from "@/components/MetricStrip"
import {
  StaffTable,
  type StaffTableRow,
} from "@/components/screens/owner/staffs/StaffTable"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  matchesTableMonthFilter,
} from "@/components/TableMonthFilter"

interface OwnerStaffClientContentProps {
  staffs: StaffTableRow[]
  canAddStaff?: boolean
  canDeleteStaff?: boolean
}

export function OwnerStaffClientContent({
  staffs,
  canAddStaff = false,
  canDeleteStaff = false,
}: OwnerStaffClientContentProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const summaryStaffs =
    monthFilter === ALL_MONTHS_VALUE
      ? staffs
      : staffs.filter((staff) =>
          matchesTableMonthFilter(staff.hiredAt, monthFilter)
        )
  const activeStaffs = summaryStaffs.filter(
    (staff) => staff.status === "active"
  ).length
  const onLeaveStaffs = summaryStaffs.filter(
    (staff) => staff.status === "on_leave"
  ).length
  const roles = new Set(
    summaryStaffs.map((staff) => staff.role).filter(Boolean)
  ).size
  const selectedMonthLabel = getTableMonthFilterLabel(
    monthFilter,
    "Selected month"
  )
  const summaryScope =
    monthFilter === ALL_MONTHS_VALUE ? "All records" : selectedMonthLabel

  return (
    <PageShell title="Staffs" description="Your team across facilities.">
      <MetricStrip
        label="Staff summary"
        items={[
          {
            label: "Total Staffs",
            value: summaryStaffs.length,
            description: summaryScope,
          },
          {
            label: "Active Staffs",
            value: activeStaffs,
            description: summaryScope,
          },
          {
            label: "On Leave",
            value: onLeaveStaffs,
            description: summaryScope,
          },
          { label: "Staff Roles", value: roles, description: summaryScope },
        ]}
      />

      <StaffTable
        staffs={staffs}
        canAddStaff={canAddStaff}
        canDeleteStaff={canDeleteStaff}
        monthFilter={monthFilter}
        onMonthFilterChange={setMonthFilter}
      />
    </PageShell>
  )
}
