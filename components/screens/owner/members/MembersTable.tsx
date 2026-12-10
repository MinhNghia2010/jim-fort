"use client"

import { useState } from "react"
import Link from "next/link"
import { CirclePlus, Search, Users } from "lucide-react"

import { cancelMemberPlan } from "@/app/(main)/members/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { StatusBadge } from "@/components/StatusBadge"
import { TableActionButton } from "@/components/TableActionButton"
import { TableRowActions } from "@/components/TableRowActions"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import {
  TablePagination,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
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

interface MembersTableProps {
  members: MemberTableRow[]
  canAddMember?: boolean
  canEditMember?: boolean
  canDeleteMember?: boolean
  monthFilter?: string
  onMonthFilterChange?: (value: string) => void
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
  monthFilter: controlledMonthFilter,
  onMonthFilterChange,
}: MembersTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>("all")
  const [internalMonthFilter, setInternalMonthFilter] =
    useState(ALL_MONTHS_VALUE)
  const [sort, setSort] = useState<MemberSort>("joined_desc")
  const [currentPage, setCurrentPage] = useState(1)

  const monthFilter = controlledMonthFilter ?? internalMonthFilter
  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    members,
    (member) => member.joinedAt
  )
  const searchedMembers = members.filter((member) => {
    const searchableText = [member.name, member.phone, member.plan]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(member.joinedAt, monthFilter)
    )
  })
  const statusTabs = countByStatus(
    searchedMembers,
    statusFilters,
    (member, value) => matchesStatus(member.status, value)
  )
  const filteredMembers = searchedMembers.filter((member) =>
    matchesStatus(member.status, statusFilter)
  )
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
  const visibleStart = paginatedMembers.length ? startIndex + 1 : 0
  const visibleEnd = Math.min(
    startIndex + TABLE_ROWS_PER_PAGE,
    sortedMembers.length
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
    if (onMonthFilterChange) {
      onMonthFilterChange(value)
    } else {
      setInternalMonthFilter(value)
    }

    setCurrentPage(1)
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-4">
          <CardTitle>Member directory</CardTitle>
          <CardDescription>
            Showing {paginatedMembers.length} of {sortedMembers.length} members
          </CardDescription>
          <CardAction className="flex items-center gap-2">
            <ExportCsvButton
              name="members"
              noun="members"
              rows={sortedMembers}
              columns={csvColumns}
            />
            {canAddMember ? (
              <TableActionButton asChild tone="create">
                <Link href="/members/create">
                  <CirclePlus data-icon="inline-start" />
                  Add Member
                </Link>
              </TableActionButton>
            ) : null}
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <div className="border-b px-4 py-2.5">
            <StatusTabs
              label="Filter members by status"
              value={statusFilter}
              options={statusTabs}
              onValueChange={handleStatusFilterChange}
            />
          </div>
          <div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
            <InputGroup className="w-full lg:w-96">
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search members..."
                aria-label="Search members"
              />
            </InputGroup>
            <TableMonthFilter
              value={monthFilter}
              options={monthFilterOptions}
              onValueChange={handleMonthFilterChange}
              label="Filter members by joined month"
            />
          </div>

          <Table
            scrollLabel="Member directory"
            aria-label="Member directory"
            className="table-auto text-[0.925rem] [&_td]:whitespace-normal [&_th]:whitespace-normal"
          >
            <TableHeader className="bg-muted/40">
              <TableRow>
                <SortableTableHead
                  className="h-12 pl-6"
                  label="Member"
                  value={sort}
                  options={memberSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Plan"
                  value={sort}
                  options={planSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Joined"
                  value={sort}
                  options={joinedSortOptions}
                  onValueChange={handleSortChange}
                />
                <TableHead className="h-12">Status</TableHead>
                <SortableTableHead
                  className="h-12"
                  label="Sessions"
                  value={sort}
                  options={sessionsSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Revenue"
                  value={sort}
                  options={revenueSortOptions}
                  onValueChange={handleSortChange}
                />
                <TableHead className="h-12 w-[10%] text-center">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedMembers.length ? (
                paginatedMembers.map((member) => (
                  <TableRow
                    key={member.id}
                    className="h-[4.5rem] cursor-pointer"
                    data-state={
                      quickView.isOpen && viewed?.id === member.id
                        ? "selected"
                        : undefined
                    }
                    onClick={rowClickHandler(() => quickView.open(member.id))}
                  >
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-10">
                          {member.avatarUrl ? (
                            <AvatarImage
                              src={member.avatarUrl}
                              alt={member.name}
                            />
                          ) : null}
                          <AvatarFallback>
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => quickView.open(member.id)}
                            className="rounded-sm text-left leading-5 font-medium break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                          >
                            {member.name}
                          </button>
                          <p className="text-xs break-words text-muted-foreground">
                            {member.phone ?? "No phone number"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{member.plan}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {dateFormatter.format(new Date(member.joinedAt))}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusBadge status={member.status} showDot>
                        {statusLabels[member.status]}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap tabular-nums">
                      {member.sessions}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap tabular-nums">
                      {currencyFormatter.format(member.revenue)}
                    </TableCell>
                    <TableCell className="w-[10%] text-center">
                      <TableRowActions
                        label={`Open actions for ${member.name}`}
                        actions={[
                          {
                            href: `/members/${member.id}`,
                            label: "View member",
                          },
                          ...(canEditMember
                            ? [
                                {
                                  href: `/members/${member.id}/edit`,
                                  label: "Edit member",
                                },
                              ]
                            : []),
                        ]}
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
                      />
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
                          Try a different search term or status filter.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing {visibleStart}-{visibleEnd} of {sortedMembers.length}{" "}
              members
            </span>
            <TablePagination
              activePage={activePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </CardContent>
      </Card>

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
    </div>
  )
}
