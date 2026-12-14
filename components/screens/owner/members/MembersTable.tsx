"use client"
import { TableToolbar } from "@/components/table/TableToolbar"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Eye, Pencil, Plus, Users } from "lucide-react"

import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
  Trend,
} from "@/components/screens/shared/OverviewSummary"
import { monthlyCounts } from "@/components/screens/shared/summary-data"
import { Button } from "@/components/ui/button"
import { cancelMemberPlan } from "@/app/(main)/members/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { StatusBadge } from "@/components/StatusBadge"
import { TableActionButton } from "@/components/TableActionButton"
import { TableRowActions } from "@/components/TableRowActions"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import {
  TablePageFooter,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import { PeopleDirectory } from "@/components/table/PeopleDirectory"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ExportCsvButton } from "@/components/table/ExportCsvButton"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
import type { CsvColumn } from "@/lib/csv"

export type MemberStatus =
  | "pending_pt_setup"
  | "pending_payment"
  | "active"
  | "expired"
  | "cancelled"

export interface MemberTableRow {
  id: string
  name: string
  phone: string | null
  avatarUrl: string | null
  plan: string
  joinedAt: string
  status: MemberStatus
  sessions: number
  revenue: number
}

export interface MembersTableProps {
  members: MemberTableRow[]
  canAddMember?: boolean
  canEditMember?: boolean
  canDeleteMember?: boolean
}

const statusFilters = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
] as const

type MemberStatusFilter = (typeof statusFilters)[number]["value"]

const memberSortOptions = [
  { value: "member_asc", label: "A-Z" },
  { value: "member_desc", label: "Z-A" },
] as const

const planSortOptions = [
  { value: "plan_asc", label: "A-Z" },
  { value: "plan_desc", label: "Z-A" },
] as const

const joinedSortOptions = [
  { value: "joined_desc", label: "Latest" },
  { value: "joined_asc", label: "Oldest" },
] as const

const sessionsSortOptions = [
  { value: "sessions_desc", label: "High-Low" },
  { value: "sessions_asc", label: "Low-High" },
] as const

const revenueSortOptions = [
  { value: "revenue_desc", label: "High-Low" },
  { value: "revenue_asc", label: "Low-High" },
] as const

type MemberSort =
  | (typeof memberSortOptions)[number]["value"]
  | (typeof planSortOptions)[number]["value"]
  | (typeof joinedSortOptions)[number]["value"]
  | (typeof sessionsSortOptions)[number]["value"]
  | (typeof revenueSortOptions)[number]["value"]

const statusLabels: Record<MemberStatus, string> = {
  pending_pt_setup: "Pending PT setup",
  pending_payment: "Pending payment",
  active: "Active",
  expired: "Expired",
  cancelled: "Cancelled",
}

const csvColumns: CsvColumn<MemberTableRow>[] = [
  { header: "Name", value: (member) => member.name },
  { header: "Phone", value: (member) => member.phone },
  { header: "Plan", value: (member) => member.plan },
  { header: "Joined", value: (member) => member.joinedAt.slice(0, 10) },
  { header: "Status", value: (member) => statusLabels[member.status] },
  { header: "Sessions", value: (member) => member.sessions },
  { header: "Revenue (USD)", value: (member) => member.revenue },
]

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "M"
  )
}

function matchesStatus(status: MemberStatus, filter: MemberStatusFilter) {
  if (filter === "all") {
    return true
  }

  if (filter === "pending") {
    return status === "pending_payment" || status === "pending_pt_setup"
  }

  return status === filter
}

function canCancelMemberPlan(status: MemberStatus) {
  return (
    status === "active" ||
    status === "pending_payment" ||
    status === "pending_pt_setup"
  )
}

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function compareDate(first: string, second: string) {
  return new Date(first).getTime() - new Date(second).getTime()
}

function sortMembers(members: MemberTableRow[], sort: MemberSort) {
  return [...members].sort((first, second) => {
    if (sort === "member_asc") {
      return compareText(first.name, second.name)
    }

    if (sort === "member_desc") {
      return compareText(second.name, first.name)
    }

    if (sort === "plan_asc") {
      return compareText(first.plan, second.plan)
    }

    if (sort === "plan_desc") {
      return compareText(second.plan, first.plan)
    }

    if (sort === "joined_asc") {
      return compareDate(first.joinedAt, second.joinedAt)
    }

    if (sort === "sessions_desc") {
      return second.sessions - first.sessions
    }

    if (sort === "sessions_asc") {
      return first.sessions - second.sessions
    }

    if (sort === "revenue_desc") {
      return second.revenue - first.revenue
    }

    if (sort === "revenue_asc") {
      return first.revenue - second.revenue
    }

    return compareDate(second.joinedAt, first.joinedAt)
  })
}

export function MembersTable({
  members,
  canAddMember = false,
  canEditMember = false,
  canDeleteMember = false,
}: MembersTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>("all")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [sort, setSort] = useState<MemberSort>("revenue_desc")
  const [currentPage, setCurrentPage] = useState(1)

  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    members,
    (member) => member.joinedAt
  )
  const cohort = members.filter((member) =>
    matchesTableMonthFilter(member.joinedAt, monthFilter)
  )
  const statusTabs = countByStatus(cohort, statusFilters, (member, value) =>
    matchesStatus(member.status, value)
  )
  const segment = cohort.filter((member) =>
    matchesStatus(member.status, statusFilter)
  )
  const segmentName = statusTabs.find(
    (tab) => tab.value === statusFilter
  )?.label
  const filteredMembers = normalizedSearch
    ? segment.filter((member) =>
        [member.name, member.phone, member.plan]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch)
      )
    : segment
  const scope = getTableMonthFilterLabel(monthFilter)
  const active = segment.filter((member) => member.status === "active").length
  const churned = segment.filter(
    (member) => member.status === "cancelled" || member.status === "expired"
  ).length
  const joins = monthlyCounts(
    members.filter((member) => matchesStatus(member.status, statusFilter)),
    (member) => member.joinedAt,
    monthFilter
  )
  const expired = segment.filter((member) => member.status === "expired").length
  const showCancelled = !expired && churned > 0
  function showMembers(status: MemberStatusFilter, month = monthFilter) {
    setSearch("")
    setMonthFilter(month)
    handleStatusFilterChange(status)
  }
  const router = useRouter()
  const quickView = useQuickView(members, (member) => member.id)
  const viewed = quickView.selected
  const sortedMembers = sortMembers(filteredMembers, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedMembers.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedMembers = sortedMembers.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: MemberSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: MemberStatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    setMonthFilter(value)
    setCurrentPage(1)
  }
  function clearFilters() {
    setSearch("")
    setStatusFilter("all")
    handleMonthFilterChange(ALL_MONTHS_VALUE)
  }
  return (
    <>
      <PeopleDirectory
        filters={
          <StatusTabs
            label="Filter members by status"
            value={statusFilter}
            options={statusTabs}
            onValueChange={handleStatusFilterChange}
          />
        }
        actions={
          <>
            <ExportCsvButton
              name="members"
              noun="members"
              rows={sortedMembers}
              columns={csvColumns}
            />
            {canAddMember && (
              <TableActionButton asChild tone="create">
                <Link href="/members/create" scroll={false}>
                  <Plus />
                  Add member
                </Link>
              </TableActionButton>
            )}
          </>
        }
        summary={
          <SummaryGrid label="Member summary">
            <Metric
              title="Members"
              value={segment.length}
              caption={statusFilter === "all" ? scope : (segmentName ?? scope)}
              info="Members matching the month and status filters. Bars show ended, pending and active plans."
              href="#directory-results"
              action="See all members"
              onAction={clearFilters}
            >
              <Bars
                values={[churned, segment.length - active - churned, active]}
              />
            </Metric>
            <Metric
              title="Active members"
              value={active}
              caption="Current plans"
              info="Share of the selected members with an active plan."
              href="#directory-results"
              action="See active"
              onAction={() => showMembers("active")}
            >
              <Ring percent={shareOf(active, segment.length)} />
            </Metric>
            <Metric
              title={
                monthFilter === ALL_MONTHS_VALUE ? "New this month" : "Joined"
              }
              value={joins.current}
              info={`Members who joined in ${joins.label}. The line shows the last five months for this status.`}
              growth={joins.growth}
              caption={
                joins.growth === undefined ? joins.label : "vs last month"
              }
              href="#directory-results"
              action={joins.current ? "See new members" : "See latest joins"}
              onAction={() => {
                showMembers(
                  statusFilter,
                  joins.current ? joins.month : ALL_MONTHS_VALUE
                )
                setSort("joined_desc")
              }}
            >
              <Trend key={joins.values.join(",")} values={joins.values} />
            </Metric>
            <Metric
              title="Churned"
              value={churned}
              caption="Expired or cancelled"
              info="Members whose plans ended. Bars compare expired and cancelled plans."
              href="#directory-results"
              action={showCancelled ? "See cancelled" : "See expired"}
              onAction={() =>
                showMembers(showCancelled ? "cancelled" : "expired")
              }
            >
              <Bars values={[expired, churned - expired]} />
            </Metric>
          </SummaryGrid>
        }
      >
        <TableToolbar
          title={`${segmentName} members`}
          noun="members"
          count={sortedMembers.length}
          search={search}
          onSearchChange={handleSearchChange}
          sort={sort}
          onSortChange={handleSortChange}
          groups={[
            ["Member", memberSortOptions],
            ["Plan", planSortOptions],
            ["Joined", joinedSortOptions],
            ["Sessions", sessionsSortOptions],
            ["Revenue", revenueSortOptions],
          ]}
          placeholder="Name, phone or plan"
        >
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={handleMonthFilterChange}
            label="Filter members by joined month"
            className="h-9 w-full sm:w-full"
          />
        </TableToolbar>

        <Table
          key={activePage}
          scrollLabel="Member directory"
          aria-label="Member directory"
          className="member-records"
        >
          <TableHeader className="bg-muted/40">
            <TableRow>
              <SortableTableHead
                className="w-[26%]"
                label="Member"
                value={sort}
                options={memberSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                label="Plan"
                value={sort}
                options={planSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                label="Joined"
                value={sort}
                options={joinedSortOptions}
                onValueChange={handleSortChange}
              />
              <TableHead>Status</TableHead>
              <SortableTableHead
                align="end"
                label="Sessions"
                value={sort}
                options={sessionsSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                align="end"
                label="Revenue"
                value={sort}
                options={revenueSortOptions}
                onValueChange={handleSortChange}
              />
              <TableHead className="w-14 text-center">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody
            key={JSON.stringify([
              normalizedSearch,
              sort,
              statusFilter,
              monthFilter,
              activePage,
            ])}
          >
            {sortedMembers.length ? (
              paginatedMembers.map((member) => (
                <TableRow
                  key={member.id}
                  className="cursor-pointer"
                  data-state={
                    quickView.isOpen && viewed?.id === member.id
                      ? "selected"
                      : undefined
                  }
                  onClick={rowClickHandler(() =>
                    router.push(`/members/${member.id}`)
                  )}
                >
                  <TableCell className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="size-8">
                        {member.avatarUrl ? (
                          <AvatarImage src={member.avatarUrl} alt="" />
                        ) : null}
                        <AvatarFallback
                          className="text-[11px] font-semibold"
                          style={{
                            backgroundColor: `color-mix(in srgb,var(--chart-${(member.id.charCodeAt(0) % 5) + 1}) 30%,var(--card))`,
                          }}
                        >
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <Link
                          href={`/members/${member.id}`}
                          title={member.name}
                          className="block max-w-full truncate rounded-sm text-left leading-[18px] font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                        >
                          {member.name}
                        </Link>
                        <p className="member-contact truncate text-xs text-muted-foreground">
                          {member.phone ?? "No phone number"}
                        </p>
                        <span className="member-small-status">
                          <StatusBadge status={member.status} showDot>
                            {statusLabels[member.status]}
                          </StatusBadge>
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="block truncate" title={member.plan}>
                      {member.plan}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {dateFormatter.format(new Date(member.joinedAt))}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <StatusBadge status={member.status} showDot>
                      {statusLabels[member.status]}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                    {member.sessions}
                  </TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                    {currencyFormatter.format(member.revenue)}
                  </TableCell>
                  <TableCell className="text-center">
                    <TableRowActions
                      label={`Open actions for ${member.name}`}
                      deleteAction={
                        canDeleteMember && canCancelMemberPlan(member.status)
                          ? {
                              action: cancelMemberPlan,
                              label: "Cancel plan",
                              confirmLabel: "Cancel plan",
                              description: `Cancel ${member.name}'s current plan? This keeps the member account and history, but cancels active or pending subscriptions, pending payments, and future scheduled PT sessions.`,
                              inputName: "memberId",
                              inputValue: member.id,
                              successMessage: "Plan cancelled",
                              title: "Cancel member plan?",
                            }
                          : undefined
                      }
                    >
                      <DropdownMenuItem
                        onSelect={() => quickView.open(member.id)}
                      >
                        <Eye />
                        Quick view
                      </DropdownMenuItem>
                      {canEditMember && (
                        <DropdownMenuItem asChild>
                          <Link
                            scroll={false}
                            href={`/members/${member.id}/edit`}
                          >
                            <Pencil />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                      )}
                    </TableRowActions>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-64">
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Users />
                      </EmptyMedia>
                      <EmptyTitle>No members found</EmptyTitle>
                      <EmptyDescription>
                        {members.length
                          ? "Try a different name, plan or filter."
                          : "No members have joined yet."}
                      </EmptyDescription>
                    </EmptyHeader>
                    {members.length > 0 && (
                      <Button variant="outline" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    )}
                  </Empty>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePageFooter
          count={sortedMembers.length}
          activePage={activePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </PeopleDirectory>

      <RowQuickView
        open={quickView.isOpen}
        onClose={quickView.close}
        title={viewed?.name ?? ""}
        description={viewed?.phone ?? "No phone number"}
        media={
          viewed ? (
            <Avatar className="size-14">
              {viewed.avatarUrl ? (
                <AvatarImage src={viewed.avatarUrl} alt="" />
              ) : null}
              <AvatarFallback>{getInitials(viewed.name)}</AvatarFallback>
            </Avatar>
          ) : null
        }
        badge={
          viewed ? (
            <StatusBadge status={viewed.status} showDot>
              {statusLabels[viewed.status]}
            </StatusBadge>
          ) : null
        }
        fields={
          viewed
            ? [
                { label: "Plan", value: viewed.plan },
                {
                  label: "Joined",
                  value: dateFormatter.format(new Date(viewed.joinedAt)),
                },
                { label: "PT sessions", value: viewed.sessions },
                {
                  label: "Revenue",
                  value: currencyFormatter.format(viewed.revenue),
                },
              ]
            : []
        }
        primaryAction={
          viewed
            ? { label: "Open profile", href: `/members/${viewed.id}` }
            : undefined
        }
        secondaryAction={
          viewed && canEditMember
            ? { label: "Edit", href: `/members/${viewed.id}/edit` }
            : undefined
        }
      />
    </>
  )
}
