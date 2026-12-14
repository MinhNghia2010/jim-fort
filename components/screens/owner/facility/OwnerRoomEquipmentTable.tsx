"use client"
import { getEquipmentHref } from "@/lib/facility-paths"
import { TableToolbar } from "@/components/table/TableToolbar"

import { useState } from "react"
import { Dumbbell } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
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

export type RoomEquipmentStatus =
  | "active"
  | "maintenance"
  | "broken"
  | "retired"

export interface OwnerRoomEquipmentRow {
  slug: string
  id: string
  name: string
  status: RoomEquipmentStatus
  code: string
  serial: string
  brand: string
  model: string
  purchasedAt: string | null
  purchasedAtLabel: string
  cost: number
  costLabel: string
  note: string | null
}

interface OwnerRoomEquipmentTableProps {
  equipments: readonly OwnerRoomEquipmentRow[]
  facilitySlug?: string
  roomSlug?: string
  canAddEquipment?: boolean
}

const machineSortOptions = [
  { value: "machine_asc", label: "A-Z" },
  { value: "machine_desc", label: "Z-A" },
] as const

const statusFilterOptions = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "maintenance", label: "Maintenance" },
  { value: "broken", label: "Broken" },
  { value: "retired", label: "Retired" },
] as const

const codeSortOptions = [
  { value: "code_asc", label: "A-Z" },
  { value: "code_desc", label: "Z-A" },
] as const

const serialSortOptions = [
  { value: "serial_asc", label: "A-Z" },
  { value: "serial_desc", label: "Z-A" },
] as const

const brandModelSortOptions = [
  { value: "brand_model_asc", label: "A-Z" },
  { value: "brand_model_desc", label: "Z-A" },
] as const

const purchasedSortOptions = [
  { value: "purchased_desc", label: "Latest" },
  { value: "purchased_asc", label: "Oldest" },
] as const

const costSortOptions = [
  { value: "cost_desc", label: "High-Low" },
  { value: "cost_asc", label: "Low-High" },
] as const

const noteSortOptions = [
  { value: "note_asc", label: "A-Z" },
  { value: "note_desc", label: "Z-A" },
] as const

type EquipmentSort =
  | (typeof machineSortOptions)[number]["value"]
  | (typeof codeSortOptions)[number]["value"]
  | (typeof serialSortOptions)[number]["value"]
  | (typeof brandModelSortOptions)[number]["value"]
  | (typeof purchasedSortOptions)[number]["value"]
  | (typeof costSortOptions)[number]["value"]
  | (typeof noteSortOptions)[number]["value"]

type EquipmentStatusFilter = (typeof statusFilterOptions)[number]["value"]

const statusLabels: Record<RoomEquipmentStatus, string> = {
  active: "Active",
  maintenance: "Maintenance",
  broken: "Broken",
  retired: "Retired",
}

function compareText(first: string | null, second: string | null) {
  return (first ?? "").localeCompare(second ?? "", undefined, {
    sensitivity: "base",
  })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function brandModel(row: OwnerRoomEquipmentRow) {
  return `${row.brand} ${row.model}`.trim()
}

function sortEquipments(
  equipments: OwnerRoomEquipmentRow[],
  sort: EquipmentSort
) {
  return [...equipments].sort((first, second) => {
    if (sort === "machine_asc") {
      return compareText(first.name, second.name)
    }

    if (sort === "machine_desc") {
      return compareText(second.name, first.name)
    }

    if (sort === "code_asc") {
      return compareText(first.code, second.code)
    }

    if (sort === "code_desc") {
      return compareText(second.code, first.code)
    }

    if (sort === "serial_asc") {
      return compareText(first.serial, second.serial)
    }

    if (sort === "serial_desc") {
      return compareText(second.serial, first.serial)
    }

    if (sort === "brand_model_asc") {
      return compareText(brandModel(first), brandModel(second))
    }

    if (sort === "brand_model_desc") {
      return compareText(brandModel(second), brandModel(first))
    }

    if (sort === "purchased_asc") {
      return (
        getDateValue(first.purchasedAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.purchasedAt, Number.MAX_SAFE_INTEGER)
      )
    }

    if (sort === "purchased_desc") {
      return (
        getDateValue(second.purchasedAt, 0) - getDateValue(first.purchasedAt, 0)
      )
    }

    if (sort === "cost_asc") {
      return first.cost - second.cost
    }

    if (sort === "cost_desc") {
      return second.cost - first.cost
    }

    if (sort === "note_desc") {
      return compareText(second.note, first.note)
    }

    return compareText(first.note, second.note)
  })
}

export function OwnerRoomEquipmentTable({
  equipments,
  facilitySlug,
  roomSlug,
  canAddEquipment = false,
}: OwnerRoomEquipmentTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<EquipmentSort>("machine_asc")
  const [statusFilter, setStatusFilter] = useState<EquipmentStatusFilter>("all")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    equipments,
    (equipment) => equipment.purchasedAt
  )
  const searchedEquipments = equipments.filter((equipment) => {
    const searchableText = [
      equipment.name,
      statusLabels[equipment.status],
      equipment.code,
      equipment.serial,
      equipment.brand,
      equipment.model,
      equipment.purchasedAtLabel,
      equipment.costLabel,
      equipment.note,
    ]
      .join(" ")
      .toLowerCase()

    return (
      (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
      matchesTableMonthFilter(equipment.purchasedAt, monthFilter)
    )
  })
  const statusTabs = countByStatus(
    searchedEquipments,
    statusFilterOptions,
    (equipment, value) => value === "all" || equipment.status === value
  )
  const filteredEquipments = searchedEquipments.filter(
    (equipment) => statusFilter === "all" || equipment.status === statusFilter
  )
  const quickView = useQuickView(equipments, (equipment) => equipment.slug)
  const viewed = quickView.selected
  const sortedEquipments = sortEquipments(filteredEquipments, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedEquipments.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedEquipments = sortedEquipments.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )
  const canShowAction = Boolean(facilitySlug && roomSlug)

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: EquipmentSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: EquipmentStatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    setMonthFilter(value)
    setCurrentPage(1)
  }

  return (
    <>
      <TableToolbar
        title="Inventory"
        noun="equipment"
        count={sortedEquipments.length}
        search={search}
        onSearchChange={handleSearchChange}
        sort={sort}
        onSortChange={handleSortChange}
        groups={[
          ["Machine", machineSortOptions],
          ["Code", codeSortOptions],
          ["Serial", serialSortOptions],
          ["Brand / Model", brandModelSortOptions],
          ["Purchased", purchasedSortOptions],
          ["Cost", costSortOptions],
          ["Note", noteSortOptions],
        ]}
        tabs={
          <StatusTabs
            label="Filter equipment by status"
            value={statusFilter}
            options={statusTabs}
            onValueChange={handleStatusFilterChange}
          />
        }
      >
        <TableMonthFilter
          value={monthFilter}
          options={monthFilterOptions}
          onValueChange={handleMonthFilterChange}
          label="Filter equipment by purchase month"
        />
      </TableToolbar>
      <Table
        key={activePage}
        data-records="equipment"
        scrollLabel="Room equipment"
        aria-label="Room equipment"
        className="table-fixed [&_td]:whitespace-normal [&_th]:whitespace-normal"
      >
        <TableHeader className="bg-muted/40">
          <TableRow>
            <SortableTableHead
              label="Machine"
              value={sort}
              options={machineSortOptions}
              onValueChange={handleSortChange}
            />
            <TableHead className="w-[max(140px,13cqw)]">Status</TableHead>
            <SortableTableHead
              className="w-[max(94px,10cqw)]"
              label="Code"
              value={sort}
              options={codeSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(110px,12cqw)]"
              label="Serial"
              value={sort}
              options={serialSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(129px,13cqw)]"
              label="Brand / Model"
              value={sort}
              options={brandModelSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(120px,12cqw)]"
              label="Purchased"
              value={sort}
              options={purchasedSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="w-[max(96px,9cqw)]"
              label="Cost"
              align="end"
              value={sort}
              options={costSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              label="Note"
              value={sort}
              options={noteSortOptions}
              onValueChange={handleSortChange}
            />
            {canShowAction ? (
              <TableHead className="w-16 text-center">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedEquipments.length ? (
            paginatedEquipments.map((equipment) => (
              <TableRow
                key={equipment.id}
                className="cursor-pointer"
                data-state={
                  quickView.isOpen && viewed?.id === equipment.id
                    ? "selected"
                    : undefined
                }
                onClick={rowClickHandler(() => quickView.open(equipment.slug))}
              >
                <TableCell className="font-medium">
                  <button
                    type="button"
                    onClick={() => quickView.open(equipment.slug)}
                    className="rounded-sm text-left break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    {equipment.name}
                  </button>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <StatusBadge status={equipment.status} showDot>
                    {statusLabels[equipment.status]}
                  </StatusBadge>
                </TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                  {equipment.code}
                </TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                  {equipment.serial}
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium break-words">{equipment.brand}</p>
                    <p className="text-xs break-words text-muted-foreground">
                      {equipment.model}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                  {equipment.purchasedAtLabel}
                </TableCell>
                <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                  {equipment.costLabel}
                </TableCell>
                <TableCell className="overflow-hidden">
                  <p className="truncate text-muted-foreground">
                    {equipment.note ?? "No note"}
                  </p>
                </TableCell>
                {canShowAction ? (
                  <TableCell className="w-16 text-center">
                    <TableRowActions
                      label={`Open actions for ${equipment.name}`}
                      actions={[
                        {
                          href: getEquipmentHref(
                            facilitySlug!,
                            roomSlug!,
                            equipment.slug
                          ),
                          label: "Details",
                        },
                      ]}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={canShowAction ? 9 : 8} className="h-64">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Dumbbell />
                    </EmptyMedia>
                    <EmptyTitle>No equipment found</EmptyTitle>
                    <EmptyDescription>
                      Try a different search term or filter
                      {canAddEquipment ? ", or add equipment to this room" : ""}
                      .
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <TablePageFooter
        count={sortedEquipments.length}
        activePage={activePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      <RowQuickView
        open={quickView.isOpen}
        onClose={quickView.close}
        title={viewed?.name ?? ""}
        description={
          viewed
            ? [viewed.brand, viewed.model].filter(Boolean).join(" · ")
            : undefined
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
                { label: "Code", value: viewed.code },
                { label: "Serial", value: viewed.serial },
                { label: "Purchased", value: viewed.purchasedAtLabel },
                { label: "Cost", value: viewed.costLabel },
                { label: "Note", value: viewed.note ?? "No note" },
              ]
            : []
        }
        primaryAction={
          viewed && canShowAction
            ? {
                label: "Open details",
                href: getEquipmentHref(facilitySlug!, roomSlug!, viewed.slug),
              }
            : undefined
        }
      />
    </>
  )
}
