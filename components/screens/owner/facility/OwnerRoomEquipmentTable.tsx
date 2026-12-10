"use client"

import { useState } from "react"
import { Dumbbell, Search } from "lucide-react"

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
  TablePagination,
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

export type RoomEquipmentStatus =
  | "active"
  | "maintenance"
  | "broken"
  | "retired"

export interface OwnerRoomEquipmentRow {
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
  facilityName?: string
  roomId?: string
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

function getEquipmentDetailHref(
  facilityName: string,
  roomId: string,
  equipmentId: string
) {
  return `/facility/${encodeURIComponent(facilityName)}/rooms/${roomId}/equipments/${equipmentId}`
}

export function OwnerRoomEquipmentTable({
  equipments,
  facilityName,
  roomId,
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
  const quickView = useQuickView(equipments, (equipment) => equipment.id)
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
  const visibleStart = paginatedEquipments.length ? startIndex + 1 : 0
  const visibleEnd = Math.min(
    startIndex + TABLE_ROWS_PER_PAGE,
    sortedEquipments.length
  )
  const canShowAction = Boolean(facilityName && roomId)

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
      <div className="border-b px-4 py-2.5">
        <StatusTabs
          label="Filter equipment by status"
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
            placeholder="Search equipment..."
            aria-label="Search equipment"
          />
        </InputGroup>
        <TableMonthFilter
          value={monthFilter}
          options={monthFilterOptions}
          onValueChange={handleMonthFilterChange}
          label="Filter equipment by purchase month"
        />
      </div>
      <Table
        scrollLabel="Room equipment"
        aria-label="Room equipment"
        className="table-fixed text-[0.925rem] [&_td]:whitespace-normal [&_th]:whitespace-normal"
      >
        <colgroup>
          <col className={canShowAction ? "w-[15%]" : "w-[17%]"} />
          <col className={canShowAction ? "w-[11%]" : "w-[12%]"} />
          <col className={canShowAction ? "w-[9%]" : "w-[10%]"} />
          <col className="w-[10%]" />
          <col className={canShowAction ? "w-[15%]" : "w-[17%]"} />
          <col className={canShowAction ? "w-[10%]" : "w-[11%]"} />
          <col className="w-[8%]" />
          <col className="w-[15%]" />
          {canShowAction ? <col className="w-[7%]" /> : null}
        </colgroup>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <SortableTableHead
              className="h-12 pl-6"
              label="Machine"
              value={sort}
              options={machineSortOptions}
              onValueChange={handleSortChange}
            />
            <TableHead className="h-12">Status</TableHead>
            <SortableTableHead
              className="h-12"
              label="Code"
              value={sort}
              options={codeSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Serial"
              value={sort}
              options={serialSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Brand / Model"
              value={sort}
              options={brandModelSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Purchased"
              value={sort}
              options={purchasedSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12"
              label="Cost"
              value={sort}
              options={costSortOptions}
              onValueChange={handleSortChange}
            />
            <SortableTableHead
              className="h-12 pr-6"
              label="Note"
              value={sort}
              options={noteSortOptions}
              onValueChange={handleSortChange}
            />
            {canShowAction ? (
              <TableHead className="h-12 text-center">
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
                className="h-[4.5rem] cursor-pointer"
                data-state={
                  quickView.isOpen && viewed?.id === equipment.id
                    ? "selected"
                    : undefined
                }
                onClick={rowClickHandler(() => quickView.open(equipment.id))}
              >
                <TableCell className="pl-6 font-medium">
                  <button
                    type="button"
                    onClick={() => quickView.open(equipment.id)}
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
                <TableCell className="font-mono font-medium whitespace-nowrap tabular-nums">
                  {equipment.costLabel}
                </TableCell>
                <TableCell className="overflow-hidden pr-6">
                  <p className="truncate text-muted-foreground">
                    {equipment.note ?? "No note"}
                  </p>
                </TableCell>
                {canShowAction ? (
                  <TableCell className="text-center">
                    <TableRowActions
                      label={`Open actions for ${equipment.name}`}
                      actions={[
                        {
                          href: getEquipmentDetailHref(
                            facilityName!,
                            roomId!,
                            equipment.id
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
      <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          Showing {visibleStart}-{visibleEnd} of {sortedEquipments.length}{" "}
          equipment records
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
                href: getEquipmentDetailHref(facilityName!, roomId!, viewed.id),
              }
            : undefined
        }
      />
    </>
  )
}
