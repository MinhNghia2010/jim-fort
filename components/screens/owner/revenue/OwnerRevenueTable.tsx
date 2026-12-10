"use client"

import { useState } from "react"
import { ReceiptText, Search } from "lucide-react"

import { ExportCsvButton } from "@/components/table/ExportCsvButton"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import type { CsvColumn } from "@/lib/csv"
import { TableRowActions } from "@/components/TableRowActions"
import type { RevenueHistoryRow } from "@/components/screens/owner/revenue/OwnerRevenuePage"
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
import { Badge } from "@/components/ui/badge"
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

const csvColumns: CsvColumn<RevenueHistoryRow>[] = [
  { header: "Paid at", value: (row) => row.paidAt },
  { header: "Member", value: (row) => row.memberName },
  { header: "Phone", value: (row) => row.memberPhone },
  { header: "Package", value: (row) => row.packageName },
  { header: "Source", value: (row) => row.type },
  { header: "Method", value: (row) => row.methodLabel },
  { header: "Subscription status", value: (row) => row.subscriptionStatus },
  { header: "Amount", value: (row) => row.amount },
]

interface OwnerRevenueTableProps {
  rows: readonly RevenueHistoryRow[]
  monthFilter?: string
  onMonthFilterChange?: (value: string) => void
}

const paidAtSortOptions = [
  { value: "paid_desc", label: "Latest" },
  { value: "paid_asc", label: "Oldest" },
] as const

const memberSortOptions = [
  { value: "member_asc", label: "A-Z" },
  { value: "member_desc", label: "Z-A" },
] as const

const packageSortOptions = [
  { value: "package_asc", label: "A-Z" },
  { value: "package_desc", label: "Z-A" },
] as const

const sourceSortOptions = [
  { value: "source_asc", label: "A-Z" },
  { value: "source_desc", label: "Z-A" },
] as const

const methodSortOptions = [
  { value: "method_asc", label: "A-Z" },
  { value: "method_desc", label: "Z-A" },
] as const

const amountSortOptions = [
  { value: "amount_desc", label: "High-Low" },
  { value: "amount_asc", label: "Low-High" },
] as const

type RevenueSort =
  | (typeof paidAtSortOptions)[number]["value"]
  | (typeof memberSortOptions)[number]["value"]
  | (typeof packageSortOptions)[number]["value"]
  | (typeof sourceSortOptions)[number]["value"]
  | (typeof methodSortOptions)[number]["value"]
  | (typeof amountSortOptions)[number]["value"]

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function sortRevenueRows(rows: RevenueHistoryRow[], sort: RevenueSort) {
  return [...rows].sort((first, second) => {
    if (sort === "paid_asc") {
      return (
        getDateValue(first.paidAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.paidAt, Number.MAX_SAFE_INTEGER)
      )
    }

    if (sort === "member_asc") {
      return compareText(first.memberName, second.memberName)
    }

    if (sort === "member_desc") {
      return compareText(second.memberName, first.memberName)
    }

    if (sort === "package_asc") {
      return compareText(first.packageName, second.packageName)
    }

    if (sort === "package_desc") {
      return compareText(second.packageName, first.packageName)
    }

    if (sort === "source_asc") {
      return compareText(first.type, second.type)
    }

    if (sort === "source_desc") {
      return compareText(second.type, first.type)
    }

    if (sort === "method_asc") {
      return compareText(first.methodLabel, second.methodLabel)
    }

    if (sort === "method_desc") {
      return compareText(second.methodLabel, first.methodLabel)
    }

    if (sort === "amount_asc") {
      return first.amount - second.amount
    }

    if (sort === "amount_desc") {
      return second.amount - first.amount
    }

    return getDateValue(second.paidAt, 0) - getDateValue(first.paidAt, 0)
  })
}

export function OwnerRevenueTable({
  rows,
  monthFilter: controlledMonthFilter,
  onMonthFilterChange,
}: OwnerRevenueTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<RevenueSort>("paid_desc")
  const [internalMonthFilter, setInternalMonthFilter] =
    useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const monthFilter = controlledMonthFilter ?? internalMonthFilter
  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    rows,
    (row) => row.paidAt
  )
  const filteredRows = rows.filter((row) => {
    const searchableText = [
      row.paidAtLabel,
      row.memberName,
      row.memberPhone,
      row.packageName,
      row.type,
      row.methodLabel,
      row.amountLabel,
      row.subscriptionStatus,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(row.paidAt, monthFilter)
    )
  })
  const sortedRows = sortRevenueRows([...filteredRows], sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedRows.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedRows = sortedRows.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )
  const visibleStart = paginatedRows.length ? startIndex + 1 : 0
  const visibleEnd = Math.min(
    startIndex + TABLE_ROWS_PER_PAGE,
    sortedRows.length
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: RevenueSort) {
    setSort(value)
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

  const quickView = useQuickView(rows, (row) => row.id)
  const viewed = quickView.selected

  return (
    <>
      <div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <InputGroup className="w-full lg:w-96">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search revenue..."
            aria-label="Search revenue"
          />
        </InputGroup>
        <div className="flex flex-wrap items-center gap-2">
          <TableMonthFilter
            value={monthFilter}
            options={monthFilterOptions}
            onValueChange={handleMonthFilterChange}
            label="Filter revenue by paid month"
          />
          <ExportCsvButton
            name="revenue"
            noun="payments"
            rows={sortedRows}
            columns={csvColumns}
          />
        </div>
      </div>
      <Table
        scrollLabel="Membership payments"
        aria-label="Membership payments"
        className="table-auto text-[0.925rem] [&_td]:whitespace-normal [&_th]:whitespace-normal"
      >
        <TableHeader className="bg-muted/40">
          <TableRow>
            <SortableTableHead
              className="h-12 pl-6"
              label="Paid at"
              value={sort}
              options={paidAtSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Member"
              value={sort}
              options={memberSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Package"
              value={sort}
              options={packageSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Source"
              value={sort}
              options={sourceSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Method"
              value={sort}
              options={methodSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Amount"
              value={sort}
              options={amountSortOptions}
              onValueChange={handleSortChange}
            />
            <TableHead className="h-12 w-[10%] text-center">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedRows.length ? (
            paginatedRows.map((row) => (
              <TableRow
                key={row.id}
                className="h-[4.5rem] cursor-pointer"
                data-state={
                  quickView.isOpen && viewed?.id === row.id
                    ? "selected"
                    : undefined
                }
                onClick={rowClickHandler(() => quickView.open(row.id))}
              >
                <TableCell className="pl-6 font-mono text-xs whitespace-nowrap text-muted-foreground">
                  {row.paidAtLabel}
                </TableCell>
                <TableCell>
                  <div>
                    <button
                      type="button"
                      onClick={() => quickView.open(row.id)}
                      className="rounded-sm text-left font-medium break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      {row.memberName}
                    </button>
                    <p className="text-xs break-words text-muted-foreground">
                      {row.memberPhone}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="break-words">{row.packageName}</TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className="h-auto min-h-5 max-w-full text-center leading-tight whitespace-normal"
                  >
                    {row.type}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.methodLabel}
                </TableCell>
                <TableCell className="font-mono font-medium whitespace-nowrap tabular-nums">
                  {row.amountLabel}
                </TableCell>
                <TableCell className="w-[10%] text-center">
                  <TableRowActions
                    label={`Open actions for ${row.packageName}`}
                    actions={[
                      {
                        href: `/payments/${row.id}`,
                        label: "View detail",
                      },
                    ]}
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
                      <ReceiptText />
                    </EmptyMedia>
                    <EmptyTitle>
                      No paid membership subscriptions yet
                    </EmptyTitle>
                    <EmptyDescription>
                      Paid subscription payments will appear here once members
                      complete checkout or when the filters match a payment.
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
          Showing {visibleStart}-{visibleEnd} of {sortedRows.length} payments
        </span>
        <TablePagination
          activePage={activePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      <RowQuickView
        open={quickView.isOpen}
        onClose={quickView.close}
        title={viewed?.amountLabel ?? ""}
        description={
          viewed ? `${viewed.packageName} · ${viewed.paidAtLabel}` : undefined
        }
        badge={viewed ? <Badge variant="secondary">{viewed.type}</Badge> : null}
        fields={
          viewed
            ? [
                { label: "Member", value: viewed.memberName },
                { label: "Phone", value: viewed.memberPhone },
                { label: "Package", value: viewed.packageName },
                { label: "Method", value: viewed.methodLabel },
                {
                  label: "Subscription",
                  value: (
                    <span className="capitalize">
                      {viewed.subscriptionStatus.replace(/_/g, " ")}
                    </span>
                  ),
                },
                { label: "Paid at", value: viewed.paidAtLabel },
              ]
            : []
        }
        primaryAction={
          viewed
            ? { label: "Open payment", href: `/payments/${viewed.id}` }
            : undefined
        }
      />
    </>
  )
}
