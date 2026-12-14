"use client"
import { TableToolbar } from "@/components/table/TableToolbar"

import { useState } from "react"
import { TicketCheck } from "lucide-react"

import { SortableTableHead } from "@/components/table/SortableTableHead"
import type { VoucherRedemptionView } from "@/components/screens/owner/vouchers/OwnerVoucherDetailPage"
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
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface OwnerVoucherRedemptionsTableProps {
  redemptions: readonly VoucherRedemptionView[]
}

const memberSortOptions = [
  { value: "member_asc", label: "A-Z" },
  { value: "member_desc", label: "Z-A" },
] as const

const planSortOptions = [
  { value: "plan_asc", label: "A-Z" },
  { value: "plan_desc", label: "Z-A" },
] as const

const discountSortOptions = [
  { value: "discount_desc", label: "High-Low" },
  { value: "discount_asc", label: "Low-High" },
] as const

const redeemedSortOptions = [
  { value: "redeemed_desc", label: "Latest" },
  { value: "redeemed_asc", label: "Oldest" },
] as const

type RedemptionSort =
  | (typeof memberSortOptions)[number]["value"]
  | (typeof planSortOptions)[number]["value"]
  | (typeof discountSortOptions)[number]["value"]
  | (typeof redeemedSortOptions)[number]["value"]

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function sortRedemptions(
  redemptions: VoucherRedemptionView[],
  sort: RedemptionSort
) {
  return [...redemptions].sort((first, second) => {
    if (sort === "member_asc") {
      return compareText(first.memberName, second.memberName)
    }

    if (sort === "member_desc") {
      return compareText(second.memberName, first.memberName)
    }

    if (sort === "plan_asc") {
      return compareText(first.membershipPlanName, second.membershipPlanName)
    }

    if (sort === "plan_desc") {
      return compareText(second.membershipPlanName, first.membershipPlanName)
    }

    if (sort === "discount_asc") {
      return first.discountAmount - second.discountAmount
    }

    if (sort === "redeemed_asc") {
      return (
        getDateValue(first.redeemedAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.redeemedAt, Number.MAX_SAFE_INTEGER)
      )
    }

    if (sort === "redeemed_desc") {
      return (
        getDateValue(second.redeemedAt, 0) - getDateValue(first.redeemedAt, 0)
      )
    }

    return second.discountAmount - first.discountAmount
  })
}

export function OwnerVoucherRedemptionsTable({
  redemptions,
}: OwnerVoucherRedemptionsTableProps) {
  const [search, setSearch] = useState("")
  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }
  const [sort, setSort] = useState<RedemptionSort>("redeemed_desc")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const monthFilterOptions = getTableMonthFilterOptions(
    redemptions,
    (redemption) => redemption.redeemedAt
  )
  const query = search.trim().toLowerCase()
  const filteredRedemptions = redemptions.filter(
    (redemption) =>
      matchesTableMonthFilter(redemption.redeemedAt, monthFilter) &&
      [
        redemption.memberName,
        redemption.membershipPlanName,
        redemption.discountAmountLabel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
  )
  const sortedRedemptions = sortRedemptions([...filteredRedemptions], sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedRedemptions.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedRedemptions = sortedRedemptions.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )

  function handleSortChange(value: RedemptionSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    setMonthFilter(value)
    setCurrentPage(1)
  }

  return (
    <>
      <TableToolbar
        title="Redemption history"
        noun="redemptions"
        count={sortedRedemptions.length}
        search={search}
        onSearchChange={handleSearchChange}
        sort={sort}
        onSortChange={handleSortChange}
        groups={[
          ["Member", memberSortOptions],
          ["Membership plan", planSortOptions],
          ["Discount", discountSortOptions],
          ["Redeemed", redeemedSortOptions],
        ]}
      >
        <TableMonthFilter
          value={monthFilter}
          options={monthFilterOptions}
          onValueChange={handleMonthFilterChange}
          label="Filter redemptions by redeemed month"
        />
      </TableToolbar>
      <Table
        key={activePage}
        data-records="redemptions"
        scrollLabel="Voucher redemptions"
        aria-label="Voucher redemptions"
        className="table-fixed [&_td]:whitespace-normal [&_th]:whitespace-normal"
      >
        <TableHeader className="bg-muted/40">
          <TableRow>
            <SortableTableHead
              label="Member"
              value={sort}
              options={memberSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              label="Membership plan"
              value={sort}
              options={planSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(125px,16cqw)]"
              label="Discount"
              align="end"
              value={sort}
              options={discountSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(180px,23cqw)]"
              label="Redeemed"
              value={sort}
              options={redeemedSortOptions}
              onValueChange={handleSortChange}
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedRedemptions.length ? (
            paginatedRedemptions.map((redemption) => (
              <TableRow key={redemption.id}>
                <TableCell data-label="Member" className="font-medium">
                  {redemption.memberName}
                </TableCell>
                <TableCell data-label="Plan" className="text-muted-foreground">
                  {redemption.membershipPlanName}
                </TableCell>
                <TableCell
                  data-label="Discount"
                  className="text-right font-medium whitespace-nowrap"
                >
                  {redemption.discountAmountLabel}
                </TableCell>
                <TableCell
                  data-label="Redeemed"
                  className="font-mono text-xs whitespace-nowrap text-muted-foreground"
                >
                  {redemption.redeemedAtLabel}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4} className="h-64">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <TicketCheck />
                    </EmptyMedia>
                    <EmptyTitle>No redemptions yet</EmptyTitle>
                    <EmptyDescription>
                      This voucher has not been redeemed by a subscription.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <TablePageFooter
        count={sortedRedemptions.length}
        activePage={activePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </>
  )
}
