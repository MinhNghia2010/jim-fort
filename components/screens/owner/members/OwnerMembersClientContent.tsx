"use client"

import { useState } from "react"

import { PageShell } from "@/components/PageShell"
import { MetricStrip } from "@/components/MetricStrip"
import {
  MembersTable,
  type MemberTableRow,
} from "@/components/screens/owner/members/MembersTable"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  getTableMonthKey,
  matchesTableMonthFilter,
} from "@/components/TableMonthFilter"

interface OwnerMembersClientContentProps {
  members: MemberTableRow[]
  canAddMember?: boolean
  canEditMember?: boolean
  canDeleteMember?: boolean
}

function isCurrentMonth(value: string) {
  const date = new Date(value)
  const now = new Date()

  return (
    date.getUTCFullYear() === now.getUTCFullYear() &&
    date.getUTCMonth() === now.getUTCMonth()
  )
}

export function OwnerMembersClientContent({
  members,
  canAddMember = false,
  canEditMember = false,
  canDeleteMember = false,
}: OwnerMembersClientContentProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const summaryMembers =
    monthFilter === ALL_MONTHS_VALUE
      ? members
      : members.filter((member) =>
          matchesTableMonthFilter(member.joinedAt, monthFilter)
        )
  const activeMembers = summaryMembers.filter(
    (member) => member.status === "active"
  ).length
  const newMembers =
    monthFilter === ALL_MONTHS_VALUE
      ? members.filter((member) => isCurrentMonth(member.joinedAt)).length
      : summaryMembers.length
  const churnedMembers = summaryMembers.filter(
    (member) => member.status === "expired" || member.status === "cancelled"
  ).length
  const selectedMonthLabel = getTableMonthFilterLabel(
    monthFilter,
    "Selected month"
  )
  const currentMonthLabel = getTableMonthFilterLabel(
    getTableMonthKey(new Date().toISOString()) ?? ALL_MONTHS_VALUE,
    "This month"
  )
  const summaryScope =
    monthFilter === ALL_MONTHS_VALUE ? "All records" : selectedMonthLabel
  const newMembersScope =
    monthFilter === ALL_MONTHS_VALUE ? currentMonthLabel : selectedMonthLabel

  return (
    <PageShell title="Members" description="Everyone with a membership.">
      <MetricStrip
        label="Member summary"
        items={[
          {
            label: "Total Members",
            value: summaryMembers.length,
            description: summaryScope,
          },
          {
            label: "Active Members",
            value: activeMembers,
            description: summaryScope,
          },
          {
            label: "New This Month",
            value: newMembers,
            description: newMembersScope,
          },
          {
            label: "Churned",
            value: churnedMembers,
            description: summaryScope,
          },
        ]}
      />

      <MembersTable
        members={members}
        canAddMember={canAddMember}
        canEditMember={canEditMember}
        canDeleteMember={canDeleteMember}
        monthFilter={monthFilter}
        onMonthFilterChange={setMonthFilter}
      />
    </PageShell>
  )
}
