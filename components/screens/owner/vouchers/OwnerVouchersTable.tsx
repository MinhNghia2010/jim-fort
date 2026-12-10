"use client"

import { useState } from "react"
import Link from "next/link"
import { BadgePercent, CirclePlus, Search, Tag } from "lucide-react"

import { deleteVoucher } from "@/app/(main)/vouchers/actions"
import { StatusBadge } from "@/components/StatusBadge"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
import type { VoucherView } from "@/components/screens/owner/vouchers/OwnerVouchersPage"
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
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface OwnerVouchersTableProps {
  vouchers: readonly VoucherView[]
  canManage: boolean
  monthFilter?: string
  onMonthFilterChange?: (value: string) => void
}

const codeSortOptions = [
  { value: "code_asc", label: "A-Z" },
  { value: "code_desc", label: "Z-A" },
] as const

const discountSortOptions = [
  { value: "discount_asc", label: "A-Z" },
  { value: "discount_desc", label: "Z-A" },
] as const

const usageSortOptions = [
  { value: "usage_desc", label: "High-Low" },
  { value: "usage_asc", label: "Low-High" },
] as const

const startsSortOptions = [
  { value: "starts_desc", label: "Latest" },
  { value: "starts_asc", label: "Oldest" },
] as const

const expiresSortOptions = [
  { value: "expires_desc", label: "Latest" },
  { value: "expires_asc", label: "Oldest" },
] as const

const statusFilterOptions = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "redeemed", label: "Redeemed" },
  { value: "disabled", label: "Disabled" },
  { value: "expired", label: "Expired" },
] as const

type VoucherSort =
  | (typeof codeSortOptions)[number]["value"]
  | (typeof discountSortOptions)[number]["value"]
  | (typeof usageSortOptions)[number]["value"]
  | (typeof startsSortOptions)[number]["value"]
  | (typeof expiresSortOptions)[number]["value"]

type VoucherStatusFilter = (typeof statusFilterOptions)[number]["value"]

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function sortVouchers(vouchers: VoucherView[], sort: VoucherSort) {
  return [...vouchers].sort((first, second) => {
    if (sort === "code_asc") {
      return compareText(first.code, second.code)
    }

    if (sort === "code_desc") {
      return compareText(second.code, first.code)
    }

    if (sort === "discount_asc") {
      return compareText(first.discountLabel, second.discountLabel)
    }

    if (sort === "discount_desc") {
      return compareText(second.discountLabel, first.discountLabel)
    }

    if (sort === "usage_asc") {
      return first.usage - second.usage
    }

    if (sort === "starts_desc") {
      return getDateValue(second.startsAt, 0) - getDateValue(first.startsAt, 0)
    }

    if (sort === "starts_asc") {
      return (
        getDateValue(first.startsAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.startsAt, Number.MAX_SAFE_INTEGER)
      )
    }

    if (sort === "expires_desc") {
      return (
        getDateValue(second.expiresAt, 0) - getDateValue(first.expiresAt, 0)
      )
    }

    if (sort === "expires_asc") {
      return (
        getDateValue(first.expiresAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.expiresAt, Number.MAX_SAFE_INTEGER)
      )
    }

    return second.usage - first.usage
  })
}

export function OwnerVouchersTable({
  vouchers,
  canManage,
  monthFilter: controlledMonthFilter,
  onMonthFilterChange,
}: OwnerVouchersTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<VoucherSort>("code_asc")
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>("all")
  const [internalMonthFilter, setInternalMonthFilter] =
    useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const monthFilter = controlledMonthFilter ?? internalMonthFilter
  const monthFilterOptions = getTableMonthFilterOptions(
    vouchers,
    (voucher) => voucher.startsAt
  )
  const normalizedSearch = search.trim().toLowerCase()
  const searchedVouchers = vouchers.filter((voucher) => {
    const searchableText = [
      voucher.code,
      voucher.discountLabel,
      voucher.status,
      voucher.startsAtLabel,
      voucher.expiresAtLabel,
    ]
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(voucher.startsAt, monthFilter)
    )
  })
  const statusTabs = countByStatus(
    searchedVouchers,
    statusFilterOptions,
    (voucher, value) => value === "all" || voucher.status === value
  )
  const filteredVouchers = searchedVouchers.filter(
    (voucher) => statusFilter === "all" || voucher.status === statusFilter
  )
  const quickView = useQuickView(vouchers, (voucher) => voucher.code)
  const viewed = quickView.selected
  const sortedVouchers = sortVouchers(filteredVouchers, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedVouchers.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedVouchers = sortedVouchers.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )
  const visibleStart = paginatedVouchers.length ? startIndex + 1 : 0
  const visibleEnd = Math.min(
    startIndex + TABLE_ROWS_PER_PAGE,
    sortedVouchers.length
  )

  function handleSortChange(value: VoucherSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: VoucherStatusFilter) {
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
    <>
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-4">
          <CardTitle>Voucher codes</CardTitle>
          <CardDescription>
            Showing {paginatedVouchers.length} of {sortedVouchers.length}{" "}
            voucher records.
          </CardDescription>
          {canManage ? (
            <CardAction>
              <TableActionButton asChild tone="create">
                <Link href="/vouchers/create">
                  <CirclePlus data-icon="inline-start" />
                  Create voucher
                </Link>
              </TableActionButton>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent className="px-0">
          <div className="border-b px-4 py-2.5">
            <StatusTabs
              label="Filter vouchers by status"
              value={statusFilter}
              options={statusTabs}
              onValueChange={handleStatusFilterChange}
            />
          </div>
          <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <InputGroup className="w-full sm:w-72">
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search vouchers..."
                aria-label="Search vouchers"
              />
            </InputGroup>

            <TableMonthFilter
              value={monthFilter}
              options={monthFilterOptions}
              onValueChange={handleMonthFilterChange}
              label="Filter vouchers by start month"
            />
          </div>
          <Table
            scrollLabel="Voucher codes"
            aria-label="Voucher codes"
            className="table-auto text-[0.925rem] [&_td]:whitespace-normal [&_th]:whitespace-normal"
          >
            <TableHeader className="bg-muted/40">
              <TableRow>
                <SortableTableHead
                  className="h-12 pl-6"
                  label="Code"
                  value={sort}
                  options={codeSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Discount"
                  value={sort}
                  options={discountSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Usage"
                  value={sort}
                  options={usageSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Starts"
                  value={sort}
                  options={startsSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="h-12"
                  label="Expires"
                  value={sort}
                  options={expiresSortOptions}
                  onValueChange={handleSortChange}
                />
                <TableHead className="h-12">Status</TableHead>
                <TableHead className="h-12 w-[10%] text-center">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedVouchers.length ? (
                paginatedVouchers.map((voucher) => (
                  <TableRow
                    key={voucher.code}
                    className="h-[4.5rem] cursor-pointer"
                    data-state={
                      quickView.isOpen && viewed?.code === voucher.code
                        ? "selected"
                        : undefined
                    }
                    onClick={rowClickHandler(() =>
                      quickView.open(voucher.code)
                    )}
                  >
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-2">
                        <BadgePercent
                          aria-hidden="true"
                          className="size-4 text-primary"
                        />
                        <button
                          type="button"
                          onClick={() => quickView.open(voucher.code)}
                          className="rounded-sm font-mono font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                        >
                          {voucher.code}
                        </button>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {voucher.discountLabel}
                    </TableCell>
                    <TableCell>
                      <div className="grid grid-cols-[3.75rem_4.5rem] items-center gap-2">
                        <span className="font-mono text-xs tabular-nums">
                          {voucher.usage} / {voucher.quantity}
                        </span>
                        <Progress
                          aria-label={`${voucher.code} usage`}
                          value={Math.min(
                            100,
                            (voucher.usage / voucher.quantity) * 100
                          )}
                          className="w-18"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                      {voucher.startsAtLabel}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                      {voucher.expiresAtLabel}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusBadge status={voucher.status} showDot />
                    </TableCell>
                    <TableCell className="w-[10%] text-center">
                      <TableRowActions
                        label={`Open actions for ${voucher.code}`}
                        actions={[
                          {
                            href: `/voucher/${encodeURIComponent(voucher.code)}`,
                            label: "View details",
                          },
                          ...(canManage
                            ? [
                                {
                                  href: `/vouchers/edit?voucher=${encodeURIComponent(voucher.code)}`,
                                  label: "Edit voucher",
                                },
                              ]
                            : []),
                        ]}
                        deleteAction={
                          canManage
                            ? {
                                action: deleteVoucher,
                                description: `Delete ${voucher.code}? This permanently removes the voucher. Vouchers with redemption history cannot be deleted.`,
                                inputName: "voucherCode",
                                inputValue: voucher.code,
                                successMessage: "Voucher deleted",
                                title: "Delete voucher?",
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
                          <Tag />
                        </EmptyMedia>
                        <EmptyTitle>No vouchers found</EmptyTitle>
                        <EmptyDescription>
                          {normalizedSearch
                            ? "Try a different search or adjust the table filters."
                            : "Create a code or choose a different status filter."}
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
              Showing {visibleStart}-{visibleEnd} of {sortedVouchers.length}{" "}
              voucher records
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
        title={viewed?.code ?? ""}
        description={viewed?.discountLabel}
        badge={viewed ? <StatusBadge status={viewed.status} showDot /> : null}
        fields={
          viewed
            ? [
                {
                  label: "Used",
                  value: `${viewed.usage} of ${viewed.quantity}`,
                },
                {
                  label: "Remaining",
                  value: Math.max(0, viewed.quantity - viewed.usage),
                },
                { label: "Starts", value: viewed.startsAtLabel },
                { label: "Expires", value: viewed.expiresAtLabel },
              ]
            : []
        }
        primaryAction={
          viewed
            ? {
                label: "Open voucher",
                href: `/voucher/${encodeURIComponent(viewed.code)}`,
              }
            : undefined
        }
        secondaryAction={
          viewed && canManage
            ? {
                label: "Edit",
                href: `/vouchers/edit?voucher=${encodeURIComponent(viewed.code)}`,
              }
            : undefined
        }
      >
        {viewed ? (
          <Progress
            aria-label={`${viewed.code} usage`}
            value={Math.min(100, (viewed.usage / viewed.quantity) * 100)}
            className="mt-6"
          />
        ) : null}
      </RowQuickView>
    </>
  )
}
