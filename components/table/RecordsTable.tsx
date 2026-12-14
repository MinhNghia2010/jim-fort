"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ChevronRight, UserRound } from "lucide-react"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { StatusBadge } from "@/components/StatusBadge"
import {
  TablePageFooter,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import {
  TableMonthFilter,
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
} from "@/components/TableMonthFilter"
import { SortableTableHead } from "./SortableTableHead"
import { TableToolbar } from "./TableToolbar"
import { StatusTabs, countByStatus } from "./StatusTabs"

type Field = {
  text: string
  detail?: string
  status?: string
  avatar?: string | null
  sort?: number | string | null
}
type RecordRow = {
  id: string
  href: string
  date?: string | null
  tags: string[]
  fields: Record<string, Field>
}
type Summary = {
  label: string
  tag: string
  caption: string
  action: string
  value?: string | number
}
type Props = {
  title: string
  noun: string
  columns: { key: string; label: string; numeric?: boolean }[]
  rows: RecordRow[]
  summary: Summary[]
  extraFilters?: { value: string; label: string }[]
  initialSort: string
  monthLabel?: string
  emptyMessage?: string
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
const zone = "Asia/Ho_Chi_Minh"
function matches(row: RecordRow, tag: string) {
  return tag === "all" || row.tags.includes(tag)
}

function FieldValue({ field }: { field: Field }) {
  if (field.status)
    return (
      <StatusBadge className="whitespace-normal" status={field.status} showDot>
        {field.text}
      </StatusBadge>
    )
  return (
    <span className="inline-flex max-w-full items-center gap-2">
      {field.avatar !== undefined && (
        <Avatar>
          <AvatarImage src={field.avatar || undefined} alt="" />
          <AvatarFallback>
            <UserRound size={16} />
          </AvatarFallback>
        </Avatar>
      )}
      <span className="min-w-0">
        {field.text}
        {field.detail && (
          <span className="block text-xs font-normal text-muted-foreground">
            {field.detail}
          </span>
        )}
      </span>
    </span>
  )
}

export function RecordsTable({
  title,
  noun,
  columns,
  rows,
  summary,
  extraFilters = [],
  initialSort,
  monthLabel,
  emptyMessage,
}: Props) {
  const [search, setSearch] = useState("")
  const [month, setMonth] = useState(ALL_MONTHS_VALUE)
  const [filter, setFilter] = useState("all")
  const [sort, setSort] = useState(initialSort)
  const [page, setPage] = useState(1)
  const months = useMemo(
    () =>
      monthLabel
        ? getTableMonthFilterOptions(rows, (row) => row.date, zone)
        : [],
    [rows, monthLabel]
  )
  const options = summary.map((item) => ({
    value: item.tag,
    label: item.tag === "all" ? "All" : item.label,
  }))
  const totals = countByStatus(rows, options, matches)
  const query = search.trim().toLowerCase()
  const searched = rows.filter(
    (row) =>
      (!query ||
        Object.values(row.fields).some((field) =>
          [field.text, field.detail].join(" ").toLowerCase().includes(query)
        )) &&
      (month === ALL_MONTHS_VALUE ||
        matchesTableMonthFilter(row.date, month, zone))
  )
  const tabs = countByStatus(searched, [...options, ...extraFilters], matches)
  const headers = columns.map((column) => ({
    ...column,
    options: ["asc", "desc"].map((direction) => ({
      value: column.key + "_" + direction,
      label: column.label + (direction === "asc" ? " ↑" : " ↓"),
    })),
  }))
  const key = sort.slice(0, sort.lastIndexOf("_"))
  const direction = sort.endsWith("_asc") ? 1 : -1
  const filtered = searched
    .filter((row) => matches(row, filter))
    .sort((a, b) => {
      const left = a.fields[key],
        right = b.fields[key]
      if (left.sort === null || right.sort === null)
        return Number(left.sort === null) - Number(right.sort === null)
      const x = left.sort ?? left.text,
        y = right.sort ?? right.text
      return (
        direction *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : collator.compare(String(x), String(y)))
      )
    })
  const pages = Math.max(1, Math.ceil(filtered.length / TABLE_ROWS_PER_PAGE))
  const active = Math.min(page, pages)
  const start = (active - 1) * TABLE_ROWS_PER_PAGE
  function changeSort(value: string) {
    setSort(value)
    setPage(1)
  }
  function select(tag: string) {
    setFilter(tag)
    setPage(1)
  }
  return (
    <>
      <SummaryGrid label={title + " summary"}>
        {summary.map((item, i) => (
          <Metric
            key={item.tag}
            title={item.label}
            value={item.value ?? totals[i].count}
            info={
              item.tag === "all"
                ? "Bars compare " +
                  summary
                    .slice(1)
                    .map((x) => x.label.toLowerCase())
                    .join(", ") +
                  " in order."
                : "Share of all " + noun + " matching this filter."
            }
            caption={item.caption}
            action={item.action}
            href="#records"
            onAction={() => {
              setSearch("")
              setMonth(ALL_MONTHS_VALUE)
              select(item.tag)
            }}
          >
            {item.tag === "all" ? (
              <Bars values={totals.slice(1).map((t) => t.count)} />
            ) : (
              <Ring percent={shareOf(totals[i].count, rows.length)} />
            )}
          </Metric>
        ))}
      </SummaryGrid>
      <Card
        id="records"
        className="min-w-0 scroll-mt-24 gap-0 overflow-hidden py-0"
      >
        <TableToolbar
          title={title}
          noun={noun}
          count={filtered.length}
          search={search}
          onSearchChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          sort={sort}
          onSortChange={changeSort}
          groups={headers.map((h) => ["", h.options])}
          tabs={
            <StatusTabs
              label={"Filter " + noun}
              options={tabs}
              value={filter}
              onValueChange={select}
            />
          }
        >
          {monthLabel && (
            <TableMonthFilter
              label={monthLabel}
              options={months}
              value={month}
              onValueChange={(value) => {
                setMonth(value)
                setPage(1)
              }}
            />
          )}
        </TableToolbar>
        {filtered.length ? (
          <Table
            key={active}
            aria-label={title}
            scrollLabel={title}
            className="max-lg:block"
          >
            <TableHeader className="max-lg:hidden">
              <TableRow>
                {headers.map((h) => (
                  <SortableTableHead
                    key={h.key}
                    label={h.label}
                    align={h.numeric ? "end" : "start"}
                    options={h.options}
                    value={sort}
                    onValueChange={changeSort}
                  />
                ))}
                <TableHead className="w-12">
                  <span className="sr-only">Details</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="max-lg:block">
              {filtered.slice(start, start + TABLE_ROWS_PER_PAGE).map((row) => (
                <TableRow
                  key={row.id}
                  className="max-lg:relative max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-3 max-lg:gap-y-2 max-lg:px-4 max-lg:py-3 sm:max-lg:grid-cols-3"
                >
                  {columns.map(({ key, label, numeric }, i) => (
                    <TableCell
                      key={key}
                      className={
                        "min-w-0 wrap-anywhere whitespace-normal max-lg:p-0 max-lg:first:pl-0 lg:py-3 " +
                        (i === 0
                          ? "font-semibold max-lg:col-span-full max-lg:pr-10"
                          : numeric
                            ? "lg:text-right"
                            : "")
                      }
                    >
                      {i === 0 ? (
                        <Link
                          prefetch={false}
                          href={row.href}
                          className="block hover:underline"
                        >
                          <FieldValue field={row.fields[key]} />
                        </Link>
                      ) : (
                        <>
                          <span className="mb-0.5 block text-xs text-muted-foreground lg:hidden">
                            {label}
                          </span>
                          <FieldValue field={row.fields[key]} />
                        </>
                      )}
                    </TableCell>
                  ))}
                  <TableCell className="max-lg:absolute max-lg:top-2 max-lg:right-2 max-lg:p-0 max-lg:last:pr-0">
                    <Link
                      prefetch={false}
                      href={row.href}
                      className="grid size-8 place-items-center rounded-full hover:bg-muted"
                      aria-label={
                        "View details for " + row.fields[columns[0].key].text
                      }
                    >
                      <ChevronRight size={16} />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="p-10 text-center text-sm text-muted-foreground">
            {!rows.length && emptyMessage
              ? emptyMessage
              : "No " + noun + " found. Try a different search or filter."}
          </p>
        )}
        <TablePageFooter
          count={filtered.length}
          activePage={active}
          totalPages={pages}
          onPageChange={setPage}
        />
      </Card>
    </>
  )
}
