"use client"
import {
  TABLE_ROWS_PER_PAGE,
  TablePageFooter,
} from "@/components/TablePagination"
import { PlanTile } from "./PlanTile"
import { ChartSegment } from "@/components/ChartSegment"
import {
  CatalogGrid,
  CatalogToolbar,
  useCatalogView,
  useCatalogMotion,
} from "../Catalog"

import { type ReactNode, useState, useTransition } from "react"
import { openMembershipPlan } from "./form/MembershipPackageForm"
import { Archive, Plus, PackageCheck, Pencil } from "lucide-react"

import {
  archiveMembershipPackage,
  deleteMembershipPackage,
} from "@/app/(main)/memberships/actions"
import { StatusBadge } from "@/components/StatusBadge"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import type {
  FacilityFilterOption,
  MembershipPlanView,
} from "@/components/screens/owner/memberships/OwnerMembershipsPage"
import { TableActionButton } from "@/components/TableActionButton"
import { TableRowActions } from "@/components/TableRowActions"
import {
  ALL_MONTHS_VALUE,
  TableMonthFilter,
  type TableMonthFilterOption,
} from "@/components/TableMonthFilter"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useOptimisticDeletion } from "@/lib/hooks/useOptimisticDeletion"
import { cn } from "@/lib/utils"

interface OwnerMembershipsTableProps {
  renderSummary: (show: (kind: (typeof planKinds)[number]) => void) => ReactNode
  plans: readonly MembershipPlanView[]
  canManage: boolean
  monthFilter?: string
  monthFilterOptions?: readonly TableMonthFilterOption[]
  onMonthFilterChange?: (value: string) => void
  facilityFilter?: string
  facilityFilterOptions?: readonly FacilityFilterOption[]
  onFacilityFilterChange?: (value: string) => void
  showFacilityColumn?: boolean
}

const planSortOptions = [
  { value: "plan_asc", label: "A-Z" },
  { value: "plan_desc", label: "Z-A" },
] as const

const priceSortOptions = [
  { value: "price_desc", label: "High-Low" },
  { value: "price_asc", label: "Low-High" },
] as const

const termSortOptions = [
  { value: "term_asc", label: "Short-Long" },
  { value: "term_desc", label: "Long-Short" },
] as const

const membersSortOptions = [
  { value: "members_desc", label: "High-Low" },
  { value: "members_asc", label: "Low-High" },
] as const

const revenueSortOptions = [
  { value: "revenue_desc", label: "High-Low" },
  { value: "revenue_asc", label: "Low-High" },
] as const

const statusOptions = ["All", "Active", "Inactive", "Archived"] as const
const planKinds = ["All", "Gym access", "Personal training"] as const
type MembershipSort =
  | (typeof planSortOptions)[number]["value"]
  | (typeof priceSortOptions)[number]["value"]
  | (typeof termSortOptions)[number]["value"]
  | (typeof membersSortOptions)[number]["value"]
  | (typeof revenueSortOptions)[number]["value"]

const sortLabels: Record<MembershipSort, string> = {
  members_desc: "Most members",
  members_asc: "Fewest members",
  revenue_desc: "Highest revenue",
  revenue_asc: "Lowest revenue",
  price_desc: "Price: high to low",
  price_asc: "Price: low to high",
  term_asc: "Shortest term",
  term_desc: "Longest term",
  plan_asc: "Name: A to Z",
  plan_desc: "Name: Z to A",
}

function compareText(first: string, second: string) {
  return first.localeCompare(second, undefined, { sensitivity: "base" })
}

function getNumberValue(value: string) {
  const number = Number(value.replace(/[^0-9.-]/g, ""))

  return Number.isFinite(number) ? number : 0
}

function getTermValue(value: string) {
  const normalizedValue = value.toLowerCase()
  const amount = Number(normalizedValue.match(/\d+(\.\d+)?/)?.[0] ?? 0)

  if (!Number.isFinite(amount)) {
    return 0
  }

  if (normalizedValue.includes("year")) {
    return amount * 365
  }

  if (normalizedValue.includes("month")) {
    return amount * 30
  }

  return amount
}

function sortPlans(plans: MembershipPlanView[], sort: MembershipSort) {
  return [...plans].sort((first, second) => {
    if (sort === "plan_desc") {
      return compareText(second.name, first.name)
    }

    if (sort === "price_desc") {
      return (
        getNumberValue(second.priceLabel) - getNumberValue(first.priceLabel)
      )
    }

    if (sort === "price_asc") {
      return (
        getNumberValue(first.priceLabel) - getNumberValue(second.priceLabel)
      )
    }

    if (sort === "term_desc") {
      return getTermValue(second.termLabel) - getTermValue(first.termLabel)
    }

    if (sort === "term_asc") {
      return getTermValue(first.termLabel) - getTermValue(second.termLabel)
    }

    if (sort === "members_desc") {
      return second.activeMembers - first.activeMembers
    }

    if (sort === "members_asc") {
      return first.activeMembers - second.activeMembers
    }

    if (sort === "revenue_desc") {
      return (
        getNumberValue(second.revenueLabel) - getNumberValue(first.revenueLabel)
      )
    }

    if (sort === "revenue_asc") {
      return (
        getNumberValue(first.revenueLabel) - getNumberValue(second.revenueLabel)
      )
    }

    return compareText(first.name, second.name)
  })
}

export function OwnerMembershipsTable({
  renderSummary,
  plans,
  canManage,
  monthFilter = ALL_MONTHS_VALUE,
  monthFilterOptions = [{ value: ALL_MONTHS_VALUE, label: "All months" }],
  onMonthFilterChange,
  facilityFilter = "all",
  facilityFilterOptions = [{ value: "all", label: "All facilities" }],
  onFacilityFilterChange,
  showFacilityColumn = false,
}: OwnerMembershipsTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<MembershipSort>("members_desc")
  const [statusFilter, setStatusFilter] =
    useState<(typeof statusOptions)[number]>("All")
  const [view, setView] = useCatalogView("plan")
  const [kind, setKind] = useState<(typeof planKinds)[number]>("All")
  const [isPending, startTransition] = useTransition()
  const {
    commitDeletion: commitPlanDeletion,
    deleteOptimistically: markPlanDeleted,
    optimisticDeletedIds: optimisticDeletedPlanIds,
  } = useOptimisticDeletion()
  const normalizedSearch = search.trim().toLowerCase()
  const totalEnrollments = plans.reduce(
    (sum, plan) => sum + plan.activeMembers,
    0
  )
  const filteredPlans = plans.filter((plan) => {
    if (optimisticDeletedPlanIds.includes(plan.id)) return false
    if (statusFilter !== "All" && plan.status !== statusFilter.toLowerCase())
      return false
    if (kind !== "All" && plan.hasPt !== (kind === "Personal training"))
      return false
    const searchableText = [
      plan.name,
      plan.description,
      plan.facilityName,
      plan.status,
      plan.priceLabel,
      plan.termLabel,
      ...plan.features,
      plan.activeMembers,
      plan.revenueLabel,
    ]
      .join(" ")
      .toLowerCase()

    return !normalizedSearch || searchableText.includes(normalizedSearch)
  })
  const sortedPlans = sortPlans(filteredPlans, sort)
  const membersHeaderLabel = canManage ? "Active members" : "Members"
  const [page, setPage] = useState(1)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedPlans.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(page, totalPages)
  const resultsRef = useCatalogMotion(view, [
    kind,
    statusFilter,
    facilityFilter,
    monthFilter,
    sort,
    normalizedSearch,
    activePage,
  ])
  const start = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedPlans = sortedPlans.slice(start, start + TABLE_ROWS_PER_PAGE)
  function changeSort(value: MembershipSort) {
    setSort(value)
    setPage(1)
  }
  const resultCount = sortedPlans.length
  return (
    <>
      {renderSummary((nextKind) => {
        setSearch("")
        setKind(nextKind)
        setStatusFilter("All")
        changeSort("members_desc")
      })}
      <section
        id="membership-results"
        tabIndex={-1}
        ref={resultsRef}
        aria-label="Membership plans"
        className="plan-catalog grid min-w-0 scroll-mt-24 grid-cols-1 gap-4"
      >
        <div className="grid min-w-0 gap-3">
          <CatalogToolbar
            noun="plan"
            placeholder="Search plans or facilities"
            search={search}
            onSearch={(value) => {
              setSearch(value)
              setPage(1)
            }}
            resultCount={resultCount}
            sort={sort}
            sortLabels={sortLabels}
            onSort={changeSort}
            view={view}
            onView={setView}
          >
            {canManage && (
              <TableActionButton
                tone="create"
                id="membership-plan-add"
                className="h-10 w-full sm:w-32"
                aria-haspopup="dialog"
                onClick={() => openMembershipPlan("add")}
              >
                <Plus data-icon="inline-start" /> Add plan
              </TableActionButton>
            )}
          </CatalogToolbar>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Plan type"
              className="mr-auto flex flex-wrap gap-1.5"
            >
              {planKinds.map((type) => (
                <button
                  type="button"
                  key={type}
                  aria-pressed={type === kind}
                  className="h-8 rounded-full border bg-[var(--glass-2)] px-3 text-xs font-medium transition-colors hover:bg-card aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  onClick={() => {
                    setKind(type)
                    setPage(1)
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
            {showFacilityColumn && onFacilityFilterChange ? (
              <Select
                value={facilityFilter}
                onValueChange={(value) => {
                  onFacilityFilterChange(value)
                  setPage(1)
                }}
              >
                <SelectTrigger
                  aria-label="Filter by facility"
                  className="h-9 min-w-0 flex-1 basis-32 sm:w-44 sm:flex-none"
                >
                  <SelectValue placeholder="All facilities" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectGroup>
                    {facilityFilterOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            ) : null}
            {onMonthFilterChange && monthFilterOptions.length > 1 ? (
              <TableMonthFilter
                value={monthFilter}
                options={monthFilterOptions}
                onValueChange={(value) => {
                  onMonthFilterChange(value)
                  setPage(1)
                }}
                label="Filter membership stats by month"
                className="min-w-0 flex-1 basis-32 sm:flex-none"
              />
            ) : null}
            <ChartSegment
              label="Filter plans by status"
              options={statusOptions}
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            />
          </div>
        </div>
        {view === "Grid" ? (
          <CatalogGrid>
            {paginatedPlans.map((plan) => (
              <PlanTile
                key={plan.id}
                plan={plan}
                total={totalEnrollments}
                canManage={canManage}
              />
            ))}
          </CatalogGrid>
        ) : (
          <Card className="min-w-0 gap-0 py-0">
            <CardContent className="px-0">
              <Table
                key={activePage}
                data-records="plans"
                aria-label="Membership plans"
                scrollLabel="Membership plan table"
                className="table-fixed [&_td]:whitespace-normal [&_th_button:focus-visible]:outline-2 [&_th_button:focus-visible]:outline-offset-2 [&_th_button:focus-visible]:outline-ring"
              >
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <SortableTableHead
                      className="pl-4"
                      label="Plan"
                      value={sort}
                      options={planSortOptions}
                      onValueChange={changeSort}
                    />
                    {showFacilityColumn ? (
                      <TableHead className="w-[13%]">Facility</TableHead>
                    ) : null}
                    <SortableTableHead
                      className="w-[max(86px,8cqw)]"
                      label="Price"
                      value={sort}
                      options={priceSortOptions}
                      onValueChange={changeSort}
                      align="end"
                    />
                    <SortableTableHead
                      className="w-[max(108px,10cqw)]"
                      label="Term"
                      align="end"
                      value={sort}
                      options={termSortOptions}
                      onValueChange={changeSort}
                    />
                    <TableHead className="w-[max(108px,10cqw)]">
                      Status
                    </TableHead>
                    <TableHead>Features</TableHead>
                    <SortableTableHead
                      className={
                        canManage
                          ? "w-[max(144px,11cqw)]"
                          : "w-[max(110px,10cqw)]"
                      }
                      label={membersHeaderLabel}
                      value={sort}
                      options={membersSortOptions}
                      onValueChange={changeSort}
                      align="end"
                    />
                    <SortableTableHead
                      className="w-[max(112px,10cqw)]"
                      label="Revenue"
                      value={sort}
                      options={revenueSortOptions}
                      onValueChange={changeSort}
                      align="end"
                    />
                    {canManage ? (
                      <TableHead className="w-16">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPlans.map((plan) => (
                    <TableRow key={plan.id} className="h-14">
                      <TableCell
                        data-label="Plan"
                        className="py-3 pl-4 whitespace-normal"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-1 size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: plan.color }}
                          />
                          <div className="min-w-0">
                            <p className="leading-5 font-semibold wrap-anywhere">
                              {canManage ? (
                                <button
                                  type="button"
                                  aria-haspopup="dialog"
                                  className="cursor-pointer text-left underline-offset-4 hover:underline"
                                  id={`membership-plan-${plan.id}`}
                                  onClick={() => openMembershipPlan(plan.id)}
                                >
                                  {plan.name}
                                </button>
                              ) : (
                                plan.name
                              )}
                            </p>
                            <p className="text-xs wrap-anywhere text-muted-foreground">
                              {plan.description}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      {showFacilityColumn ? (
                        <TableCell
                          data-label="Facility"
                          className="wrap-anywhere whitespace-normal text-muted-foreground"
                        >
                          {plan.facilityName}
                        </TableCell>
                      ) : null}
                      <TableCell
                        data-label="Price"
                        className="text-right font-medium tabular-nums"
                      >
                        {plan.priceLabel}
                      </TableCell>
                      <TableCell
                        data-label="Term"
                        className="text-right whitespace-nowrap text-muted-foreground"
                      >
                        {plan.termLabel}
                      </TableCell>
                      <TableCell
                        data-label="Status"
                        className="whitespace-nowrap"
                      >
                        <StatusBadge status={plan.status} showDot />
                      </TableCell>
                      <TableCell
                        data-label="Features"
                        className="whitespace-normal"
                      >
                        {plan.features.length ? (
                          <span className="text-xs wrap-anywhere text-muted-foreground">
                            {plan.features.join(" · ")}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            No listed features
                          </span>
                        )}
                      </TableCell>
                      <TableCell
                        data-label={membersHeaderLabel}
                        className="text-right tabular-nums"
                      >
                        {plan.activeMembers.toLocaleString("en-US")}
                      </TableCell>
                      <TableCell
                        data-label="Revenue"
                        className={cn(
                          "text-right tabular-nums",
                          !canManage && "pr-4"
                        )}
                      >
                        {plan.revenueLabel}
                      </TableCell>
                      {canManage ? (
                        <TableCell
                          data-label="Actions"
                          className="pr-4 text-right"
                        >
                          <TableRowActions
                            label={`Open actions for ${plan.name}`}
                            deleteAction={{
                              action: deleteMembershipPackage,
                              description: `Delete ${plan.name}? This permanently removes the plan and its room access. Plans with subscription history must be archived instead.`,
                              inputName: "packageId",
                              inputValue: plan.id,
                              onDeleteSuccess: () =>
                                commitPlanDeletion(plan.id),
                              onOptimisticDelete: () =>
                                markPlanDeleted(plan.id),
                              successMessage: "Membership plan deleted",
                              title: "Delete membership plan?",
                            }}
                          >
                            <DropdownMenuItem
                              onSelect={() => openMembershipPlan(plan.id)}
                            >
                              <Pencil data-icon="inline-start" />
                              Edit
                            </DropdownMenuItem>
                            {plan.status !== "archived" ? (
                              <DropdownMenuItem
                                disabled={isPending}
                                onSelect={(e) => {
                                  e.preventDefault()
                                  startTransition(async () => {
                                    const formData = new FormData()
                                    formData.append("packageId", plan.id)
                                    await archiveMembershipPackage(formData)
                                  })
                                }}
                              >
                                <Archive data-icon="inline-start" />
                                Archive
                              </DropdownMenuItem>
                            ) : null}
                          </TableRowActions>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
        <TablePageFooter
          count={resultCount}
          activePage={activePage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
        {!resultCount ? (
          <Empty className="min-h-48">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageCheck />
              </EmptyMedia>
              <EmptyTitle>No membership plans found</EmptyTitle>
              {plans.length || facilityFilter !== "all" ? (
                <EmptyDescription>
                  Try another search or change the filters.
                  <button
                    type="button"
                    className="mx-auto mt-3 block font-semibold text-foreground underline underline-offset-4"
                    onClick={() => {
                      setSearch("")
                      setKind("All")
                      setStatusFilter("All")
                      setPage(1)
                      onFacilityFilterChange?.("all")
                    }}
                  >
                    Clear filters
                  </button>
                </EmptyDescription>
              ) : null}
            </EmptyHeader>
          </Empty>
        ) : null}
      </section>
    </>
  )
}
