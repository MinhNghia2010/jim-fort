"use client"
import {
  CatalogGrid,
  CatalogToolbar,
  catalogTileClass,
  useCatalogView,
  useCatalogMotion,
} from "../Catalog"
import { NativeSelect } from "@/components/ui/native-select"
import { ChartSegment } from "@/components/ChartSegment"

import { type ReactNode, useState } from "react"
import Link from "next/link"
import { BadgePercent, Plus, Tag, Ticket } from "lucide-react"

import { deleteVoucher } from "@/app/(main)/vouchers/actions"
import { StatusBadge } from "@/components/StatusBadge"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"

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
  TablePageFooter,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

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
  renderSummary: (
    show: (sort: VoucherSort, status?: VoucherStatusFilter) => void
  ) => ReactNode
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

const statuses = [
  "All",
  "Active",
  "Scheduled",
  "Redeemed",
  "Disabled",
  "Expired",
] as const
const kinds = ["All", "Percentage", "Fixed amount"] as const

type VoucherSort =
  | "impact_desc"
  | "rate_desc"
  | (typeof codeSortOptions)[number]["value"]
  | (typeof discountSortOptions)[number]["value"]
  | (typeof usageSortOptions)[number]["value"]
  | (typeof startsSortOptions)[number]["value"]
  | (typeof expiresSortOptions)[number]["value"]

type VoucherStatusFilter = (typeof statuses)[number]
const sortLabels: Record<VoucherSort, string> = {
  usage_desc: "Most used",
  impact_desc: "Highest impact",
  rate_desc: "Highest usage rate",
  usage_asc: "Least used",
  code_asc: "Code: A to Z",
  code_desc: "Code: Z to A",
  discount_asc: "Discount: A to Z",
  discount_desc: "Discount: Z to A",
  starts_desc: "Latest start",
  starts_asc: "Earliest start",
  expires_asc: "Expires soonest",
  expires_desc: "Expires latest",
}

function VoucherTile({
  voucher,
  open,
}: {
  voucher: VoucherView
  open: () => void
}) {
  const used = Math.min(100, (voucher.usage / voucher.quantity) * 100)
  const Icon = voucher.discountType === "percentage" ? BadgePercent : Ticket
  return (
    <button
      type="button"
      className={catalogTileClass}
      onClick={open}
      aria-haspopup="dialog"
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span className="grid size-11 place-items-center rounded-[13px] bg-foreground/15 text-foreground/80">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <StatusBadge
          status={voucher.status}
          className="bg-foreground/5 px-2 py-1"
        />
      </span>
      <span className="mt-1 grid w-full gap-1">
        <strong
          className="truncate text-[15px] font-semibold text-foreground"
          title={voucher.code}
        >
          {voucher.code}
        </strong>
        <span>Starts {voucher.startsAtLabel}</span>
      </span>
      <strong className="text-[21px] font-semibold tracking-tight wrap-anywhere text-foreground">
        {voucher.discountLabel}
      </strong>
      <span className="mt-auto grid w-full gap-2">
        <span className="flex flex-wrap justify-between gap-1">
          <span>
            <b className="text-foreground">{voucher.usage}</b> of{" "}
            {voucher.quantity} used
          </span>
          <span>{Math.round(used)}%</span>
        </span>
        <span className="h-[7px] overflow-hidden rounded-full bg-foreground/5">
          <span
            className="chart-progress block h-full rounded-full bg-success"
            style={{ width: used + "%" }}
          />
        </span>
      </span>
      <span className="flex w-full flex-wrap justify-between gap-1 border-t pt-3">
        <span>{voucher.expiresAt ? "Expires" : "Validity"}</span>
        <b className="text-foreground">{voucher.expiresAtLabel}</b>
      </span>
    </button>
  )
}

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function sortVouchers(vouchers: VoucherView[], sort: VoucherSort) {
  return [...vouchers].sort((first, second) => {
    if (sort === "impact_desc")
      return second.discountImpact - first.discountImpact
    if (sort === "rate_desc") {
      const rate = (v: VoucherView) => (v.quantity ? v.usage / v.quantity : 0)
      return rate(second) - rate(first)
    }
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
  renderSummary,
  vouchers,
  canManage,
  monthFilter: controlledMonthFilter,
  onMonthFilterChange,
}: OwnerVouchersTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<VoucherSort>("usage_desc")
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>("All")
  const [kind, setKind] = useState<(typeof kinds)[number]>("All")
  const [view, setView] = useCatalogView("voucher")
  const [internalMonthFilter, setInternalMonthFilter] =
    useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const monthFilter = controlledMonthFilter ?? internalMonthFilter
  const monthFilterOptions = getTableMonthFilterOptions(
    vouchers,
    (voucher) => voucher.startsAt,
    "Asia/Ho_Chi_Minh"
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
      matchesTableMonthFilter(voucher.startsAt, monthFilter, "Asia/Ho_Chi_Minh")
    )
  })
  const filteredVouchers = searchedVouchers.filter(
    (voucher) =>
      (statusFilter === "All" ||
        voucher.status === statusFilter.toLowerCase()) &&
      (kind === "All" ||
        voucher.discountType ===
          (kind === "Percentage" ? "percentage" : "amount"))
  )
  const quickView = useQuickView(vouchers, (voucher) => voucher.code)
  const viewed = quickView.selected
  const sortedVouchers = sortVouchers(filteredVouchers, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedVouchers.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const resultsRef = useCatalogMotion(view, [
    kind,
    statusFilter,
    monthFilter,
    sort,
    normalizedSearch,
    activePage,
  ])
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedVouchers = sortedVouchers.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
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
      {renderSummary((nextSort, status = "All") => {
        setSearch("")
        setKind("All")
        setStatusFilter(status)
        handleSortChange(nextSort)
      })}
      <section
        id="voucher-results"
        tabIndex={-1}
        ref={resultsRef}
        aria-label="Voucher codes"
        className="plan-catalog grid min-w-0 scroll-mt-24 grid-cols-1 gap-4"
      >
        <div className="grid min-w-0 gap-3">
          <CatalogToolbar
            noun="voucher"
            placeholder="Search codes or discounts"
            search={search}
            onSearch={handleSearchChange}
            resultCount={sortedVouchers.length}
            sort={sort}
            sortLabels={sortLabels}
            onSort={handleSortChange}
            view={view}
            onView={setView}
          >
            {canManage && (
              <TableActionButton
                asChild
                tone="create"
                className="h-10 w-full sm:w-32"
              >
                <Link href="/vouchers/create">
                  <Plus data-icon="inline-start" />
                  Add voucher
                </Link>
              </TableActionButton>
            )}
          </CatalogToolbar>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Discount type"
              className="mr-auto flex flex-wrap gap-1.5"
            >
              {kinds.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={kind === type}
                  onClick={() => {
                    setKind(type)
                    setCurrentPage(1)
                  }}
                  className="h-8 rounded-full border bg-[var(--glass-2)] px-3 text-xs font-medium transition-colors hover:bg-card aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {type}
                </button>
              ))}
            </div>
            {monthFilterOptions.length > 1 && (
              <TableMonthFilter
                value={monthFilter}
                options={monthFilterOptions}
                onValueChange={handleMonthFilterChange}
                label="Filter vouchers by start month"
                className="min-w-0 max-sm:flex-1 max-sm:basis-32"
              />
            )}
            <NativeSelect
              aria-label="Voucher status"
              value={statusFilter}
              onChange={(e) =>
                handleStatusFilterChange(e.target.value as VoucherStatusFilter)
              }
              className="min-w-0 flex-1 basis-32 sm:hidden"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All statuses" : status}
                </option>
              ))}
            </NativeSelect>
            <div className="hidden sm:block">
              <ChartSegment
                label="Filter vouchers by status"
                options={statuses}
                value={statusFilter}
                onChange={handleStatusFilterChange}
              />
            </div>
          </div>
        </div>
        {!sortedVouchers.length ? (
          <Empty className="min-h-48">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Tag />
              </EmptyMedia>
              <EmptyTitle>No vouchers found</EmptyTitle>
              {vouchers.length > 0 && (
                <EmptyDescription>
                  Try another search or change the filters.
                  <button
                    type="button"
                    className="mx-auto mt-3 block font-semibold text-foreground underline underline-offset-4"
                    onClick={() => {
                      setSearch("")
                      setKind("All")
                      setStatusFilter("All")
                      handleMonthFilterChange(ALL_MONTHS_VALUE)
                    }}
                  >
                    Clear filters
                  </button>
                </EmptyDescription>
              )}
            </EmptyHeader>
          </Empty>
        ) : view === "Grid" ? (
          <CatalogGrid>
            {paginatedVouchers.map((voucher) => (
              <VoucherTile
                key={voucher.code}
                voucher={voucher}
                open={() => quickView.open(voucher.code)}
              />
            ))}
          </CatalogGrid>
        ) : (
          <Card className="min-w-0 gap-0 overflow-hidden py-0">
            <CardContent className="px-0">
              <Table
                key={activePage}
                data-records="vouchers"
                scrollLabel="Voucher codes"
                aria-label="Voucher codes"
                className="table-fixed [&_td]:whitespace-normal [&_th]:whitespace-normal"
              >
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <SortableTableHead
                      label="Code"
                      value={sort}
                      options={codeSortOptions}
                      onValueChange={handleSortChange}
                    />
                    <SortableTableHead
                      className="w-[max(112px,12cqw)]"
                      label="Discount"
                      value={sort}
                      options={discountSortOptions}
                      onValueChange={handleSortChange}
                    />
                    <SortableTableHead
                      className="w-[max(176px,20cqw)]"
                      label="Usage"
                      value={sort}
                      options={usageSortOptions}
                      onValueChange={handleSortChange}
                    />
                    <SortableTableHead
                      className="w-[max(128px,14cqw)]"
                      label="Starts"
                      value={sort}
                      options={startsSortOptions}
                      onValueChange={handleSortChange}
                    />
                    <SortableTableHead
                      className="w-[max(128px,14cqw)]"
                      label="Expires"
                      value={sort}
                      options={expiresSortOptions}
                      onValueChange={handleSortChange}
                    />
                    <TableHead className="w-[max(128px,14cqw)]">
                      Status
                    </TableHead>
                    <TableHead className="w-16 text-center">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedVouchers.map((voucher) => (
                    <TableRow
                      key={voucher.code}
                      className="cursor-pointer"
                      data-state={
                        quickView.isOpen && viewed?.code === voucher.code
                          ? "selected"
                          : undefined
                      }
                      onClick={rowClickHandler(() =>
                        quickView.open(voucher.code)
                      )}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <BadgePercent
                            aria-hidden="true"
                            className="size-4 shrink-0 text-primary"
                          />
                          <button
                            type="button"
                            onClick={() => quickView.open(voucher.code)}
                            className="min-w-0 rounded-sm text-left font-mono font-medium wrap-anywhere outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                          >
                            {voucher.code}
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {voucher.discountLabel}
                      </TableCell>
                      <TableCell>
                        <div className="grid grid-cols-[minmax(3.75rem,0.8fr)_minmax(0,1fr)] items-center gap-2.5">
                          <span className="font-mono text-xs tabular-nums">
                            {voucher.usage} / {voucher.quantity}
                          </span>
                          <Progress
                            aria-label={`${voucher.code} usage`}
                            value={Math.min(
                              100,
                              (voucher.usage / voucher.quantity) * 100
                            )}
                            className="max-w-28 bg-foreground/5 [&_[data-slot=progress-indicator]]:bg-success"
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
                      <TableCell className="w-16 text-center">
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
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
        <TablePageFooter
          count={sortedVouchers.length}
          activePage={activePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </section>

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
