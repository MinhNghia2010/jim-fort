"use client"
import { TableToolbar } from "@/components/table/TableToolbar"

import { useState } from "react"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { monthlyCounts } from "@/components/screens/shared/summary-data"
import Link from "next/link"
import { CirclePlus, UserCog } from "lucide-react"

import { deleteStaff } from "@/app/(main)/staffs/actions"
import { StatusBadge } from "@/components/StatusBadge"
import { TableActionButton } from "@/components/TableActionButton"
import { TableRowActions } from "@/components/TableRowActions"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
import { useOptimisticDeletion } from "@/lib/hooks/useOptimisticDeletion"
import { cn } from "@/lib/utils"

export type StaffStatus = "active" | "inactive" | "on_leave" | "terminated"

export interface StaffTableRow {
  id: string
  name: string
  phone: string | null
  avatarUrl: string | null
  role: string | null
  status: StaffStatus
  hiredAt: string | null
  note: string | null
}

interface StaffTableProps {
  staffs: StaffTableRow[]
  canAddStaff?: boolean
  canDeleteStaff?: boolean
}

const statusFilters = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On Leave" },
  { value: "inactive", label: "Inactive" },
  { value: "terminated", label: "Terminated" },
] as const

type StaffStatusFilter = (typeof statusFilters)[number]["value"]

const staffSortOptions = [
  { value: "staff_asc", label: "A-Z" },
  { value: "staff_desc", label: "Z-A" },
] as const

const roleSortOptions = [
  { value: "role_asc", label: "A-Z" },
  { value: "role_desc", label: "Z-A" },
] as const

const phoneSortOptions = [
  { value: "phone_asc", label: "A-Z" },
  { value: "phone_desc", label: "Z-A" },
] as const

const hiredSortOptions = [
  { value: "hired_desc", label: "Latest" },
  { value: "hired_asc", label: "Oldest" },
] as const

const notesSortOptions = [
  { value: "notes_asc", label: "A-Z" },
  { value: "notes_desc", label: "Z-A" },
] as const

type StaffSort =
  | (typeof staffSortOptions)[number]["value"]
  | (typeof roleSortOptions)[number]["value"]
  | (typeof phoneSortOptions)[number]["value"]
  | (typeof hiredSortOptions)[number]["value"]
  | (typeof notesSortOptions)[number]["value"]

const statusLabels: Record<StaffStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  on_leave: "On leave",
  terminated: "Terminated",
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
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
      .toUpperCase() || "S"
  )
}

function compareText(first: string | null, second: string | null) {
  return (first ?? "").localeCompare(second ?? "", undefined, {
    sensitivity: "base",
  })
}

function getDateValue(value: string | null) {
  return value ? new Date(value).getTime() : 0
}

function sortStaffs(staffs: StaffTableRow[], sort: StaffSort) {
  return [...staffs].sort((first, second) => {
    if (sort === "staff_asc") {
      return compareText(first.name, second.name)
    }

    if (sort === "staff_desc") {
      return compareText(second.name, first.name)
    }

    if (sort === "role_asc") {
      return compareText(first.role, second.role)
    }

    if (sort === "role_desc") {
      return compareText(second.role, first.role)
    }

    if (sort === "phone_asc") {
      return compareText(first.phone, second.phone)
    }

    if (sort === "phone_desc") {
      return compareText(second.phone, first.phone)
    }

    if (sort === "hired_asc") {
      return getDateValue(first.hiredAt) - getDateValue(second.hiredAt)
    }

    if (sort === "notes_asc") {
      return compareText(first.note, second.note)
    }

    if (sort === "notes_desc") {
      return compareText(second.note, first.note)
    }

    return getDateValue(second.hiredAt) - getDateValue(first.hiredAt)
  })
}

export function StaffTable({
  staffs,
  canAddStaff = false,
  canDeleteStaff = false,
}: StaffTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StaffStatusFilter>("all")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [sort, setSort] = useState<StaffSort>("staff_asc")
  const [currentPage, setCurrentPage] = useState(1)
  const {
    commitDeletion: commitStaffDeletion,
    deleteOptimistically: markStaffDeleted,
    optimisticDeletedIds: optimisticDeletedStaffIds,
  } = useOptimisticDeletion()

  const cohort = staffs.filter((staff) =>
    matchesTableMonthFilter(staff.hiredAt, monthFilter)
  )
  const active = cohort.filter((staff) => staff.status === "active").length
  const leave = cohort.filter((staff) => staff.status === "on_leave").length
  const roles = new Map<string, number>()
  for (const staff of cohort)
    if (staff.role) roles.set(staff.role, (roles.get(staff.role) ?? 0) + 1)
  const hires = monthlyCounts(staffs, (staff) => staff.hiredAt, monthFilter)
  function showStaff(status: StaffStatusFilter) {
    setSearch("")
    handleStatusFilterChange(status)
  }
  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    staffs,
    (staff) => staff.hiredAt
  )
  const searchedStaffs = cohort.filter((staff) => {
    const searchableText = [staff.name, staff.phone, staff.role, staff.note]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()

    return !normalizedSearch || searchableText.includes(normalizedSearch)
  })
  const statusTabs = countByStatus(
    searchedStaffs,
    statusFilters,
    (staff, value) => value === "all" || staff.status === value
  )
  const filteredStaffs = searchedStaffs.filter(
    (staff) => statusFilter === "all" || staff.status === statusFilter
  )
  const quickView = useQuickView(staffs, (staff) => staff.id)
  const viewed = quickView.selected
  const sortedStaffs = sortStaffs(filteredStaffs, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedStaffs.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedStaffs = sortedStaffs.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: StaffSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: StaffStatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    setMonthFilter(value)
    setCurrentPage(1)
  }

  return (
    <>
      <PeopleDirectory
        filters={
          <StatusTabs
            label="Filter staff by status"
            value={statusFilter}
            options={statusTabs}
            onValueChange={handleStatusFilterChange}
          />
        }
        actions={
          canAddStaff && (
            <TableActionButton asChild tone="create">
              <Link href="/staffs/add">
                <CirclePlus data-icon="inline-start" />
                Add staff
              </Link>
            </TableActionButton>
          )
        }
        summary={
          <SummaryGrid label="Staff summary">
            <Metric
              title="Total staff"
              value={cohort.length}
              caption={
                monthFilter === ALL_MONTHS_VALUE ? "All records" : hires.label
              }
              info="Staff in the selected hiring period. Bars show hires in the last three months, excluding unknown hire dates."
              href="#directory-results"
              action="See all staff"
              onAction={() => {
                showStaff("all")
                setMonthFilter(ALL_MONTHS_VALUE)
              }}
            >
              <Bars values={hires.values.slice(-3)} />
            </Metric>
            <Metric
              title="Active staff"
              value={active}
              caption={`Of ${cohort.length} staff`}
              info="Share of staff in this hiring period who are active."
              href="#directory-results"
              action="See active"
              onAction={() => showStaff("active")}
            >
              <Ring percent={shareOf(active, cohort.length)} />
            </Metric>
            <Metric
              title="On leave"
              value={leave}
              caption="Temporarily away"
              info="Share of staff in this hiring period currently on leave."
              href="#directory-results"
              action="View leave list"
              onAction={() => showStaff("on_leave")}
            >
              <Ring percent={shareOf(leave, cohort.length)} />
            </Metric>
            <Metric
              title="Staff roles"
              value={roles.size}
              caption="Distinct roles"
              info="Number of assigned roles. Bars compare staff counts for the ten most common roles."
              href="#directory-results"
              action="Sort by role"
              onAction={() => {
                showStaff("all")
                setSort("role_asc")
              }}
            >
              <Bars
                thin
                values={[...roles.values()].sort((a, b) => a - b).slice(-10)}
              />
            </Metric>
          </SummaryGrid>
        }
      >
        <TableToolbar
          title="Staff directory"
          noun="staff"
          count={sortedStaffs.length}
          search={search}
          onSearchChange={handleSearchChange}
          sort={sort}
          onSortChange={handleSortChange}
          groups={[
            ["Staff", staffSortOptions],
            ["Role", roleSortOptions],
            ["Phone", phoneSortOptions],
            ["Hired", hiredSortOptions],
            ["Notes", notesSortOptions],
          ]}
        >
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={handleMonthFilterChange}
            label="Filter staffs by hired month"
          />
        </TableToolbar>
        <Table
          key={activePage}
          data-records="staff"
          scrollLabel="Staff directory"
          aria-label="Staff directory"
          className="table-fixed [&_td]:whitespace-normal [&_th]:whitespace-normal"
        >
          <TableHeader className="bg-muted/40">
            <TableRow>
              <SortableTableHead
                label="Staff"
                value={sort}
                options={staffSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                className="w-[max(130px,14cqw)]"
                label="Role"
                value={sort}
                options={roleSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                className="w-[max(136px,15cqw)]"
                label="Phone"
                value={sort}
                options={phoneSortOptions}
                onValueChange={handleSortChange}
              />
              <SortableTableHead
                className="w-[max(124px,13cqw)]"
                label="Hired"
                value={sort}
                options={hiredSortOptions}
                onValueChange={handleSortChange}
              />
              <TableHead className="w-[max(120px,12cqw)]">Status</TableHead>
              <SortableTableHead
                label="Notes"
                value={sort}
                options={notesSortOptions}
                onValueChange={handleSortChange}
              />
              <TableHead className="w-16 text-center">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedStaffs.length ? (
              paginatedStaffs.map((staff) => (
                <TableRow
                  key={staff.id}
                  aria-hidden={optimisticDeletedStaffIds.includes(staff.id)}
                  className={cn(
                    "cursor-pointer",
                    optimisticDeletedStaffIds.includes(staff.id) && "hidden"
                  )}
                  data-state={
                    quickView.isOpen && viewed?.id === staff.id
                      ? "selected"
                      : undefined
                  }
                  onClick={rowClickHandler(() => quickView.open(staff.id))}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        {staff.avatarUrl ? (
                          <AvatarImage src={staff.avatarUrl} alt={staff.name} />
                        ) : null}
                        <AvatarFallback>
                          {getInitials(staff.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => quickView.open(staff.id)}
                          className="rounded-sm text-left leading-5 font-semibold break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                        >
                          {staff.name}
                        </button>
                        <p className="staff-role text-xs break-words text-muted-foreground">
                          {staff.role ?? "Staff member"}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {staff.role ? (
                      <span className="font-medium">{staff.role}</span>
                    ) : (
                      <span className="text-muted-foreground">No role</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {staff.phone ?? "No phone number"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {staff.hiredAt
                      ? dateFormatter.format(new Date(staff.hiredAt))
                      : "Not recorded"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <StatusBadge status={staff.status} showDot>
                      {statusLabels[staff.status]}
                    </StatusBadge>
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <p className="truncate text-muted-foreground">
                      {staff.note ?? "No notes"}
                    </p>
                  </TableCell>
                  <TableCell className="w-16 text-center">
                    <TableRowActions
                      label={`Open actions for ${staff.name}`}
                      actions={[
                        {
                          href: `/staffs/${staff.id}`,
                          label: "View staff",
                        },
                        {
                          href: `/staffs/${staff.id}/edit`,
                          label: "Edit staff",
                        },
                      ]}
                      deleteAction={
                        canDeleteStaff
                          ? {
                              action: deleteStaff,
                              description: `Delete ${staff.name}? Directory records are removed permanently. Login accounts are deleted only when they have no protected operational history.`,
                              inputName: "staffId",
                              inputValue: staff.id,
                              onDeleteSuccess: () =>
                                commitStaffDeletion(staff.id),
                              onOptimisticDelete: () =>
                                markStaffDeleted(staff.id),
                              successMessage: "Staff deleted",
                              title: "Delete staff record?",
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
                        <UserCog />
                      </EmptyMedia>
                      <EmptyTitle>No staffs found</EmptyTitle>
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
        <TablePageFooter
          count={sortedStaffs.length}
          activePage={activePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </PeopleDirectory>

      <RowQuickView
        open={quickView.isOpen}
        onClose={quickView.close}
        title={viewed?.name ?? ""}
        description={viewed?.role ?? "Staff member"}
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
                { label: "Phone", value: viewed.phone ?? "No phone number" },
                {
                  label: "Hired",
                  value: viewed.hiredAt
                    ? dateFormatter.format(new Date(viewed.hiredAt))
                    : "Not recorded",
                },
                { label: "Notes", value: viewed.note ?? "No notes" },
              ]
            : []
        }
        primaryAction={
          viewed
            ? { label: "Open profile", href: `/staffs/${viewed.id}` }
            : undefined
        }
        secondaryAction={
          viewed
            ? { label: "Edit", href: `/staffs/${viewed.id}/edit` }
            : undefined
        }
      />
    </>
  )
}
