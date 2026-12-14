"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Download } from "lucide-react"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { downloadCsv, toCsv } from "@/lib/csv"
import { OwnerRevenueTable } from "./OwnerRevenueTable"
import type { OwnerRevenuePageProps } from "./OwnerRevenuePage"
import { analyze, ranges, type Range, type Report } from "./analytics"
import { ChartSegment } from "@/components/ChartSegment"
import { Metrics, RevenueTrend, PaymentSplit } from "./RevenueCharts"
import { Breakdowns } from "./Breakdowns"

function exportTrend(
  report: Report,
  compare: boolean,
  range: Range,
  method: string,
  demo: boolean
) {
  const columns = [
    { header: "Date", value: (row: Report["series"][number]) => row.key },
    {
      header: "Revenue",
      value: (row: Report["series"][number]) => row.revenue,
    },
    {
      header: "Previous date",
      value: (row: Report["series"][number]) => row.previousKey,
    },
    {
      header: "Previous revenue",
      value: (row: Report["series"][number]) => row.previous,
    },
  ]
  downloadCsv(
    (demo ? "demo-revenue-" : "revenue-") + range + "-" + method + ".csv",
    toCsv(report.series, columns.slice(0, compare ? 4 : 2))
  )
}

export function OwnerRevenueClientContent({
  rows,
  todayKey,
  demo,
  errorMessage,
}: OwnerRevenuePageProps) {
  const [range, setRange] = useState<Range>(() => {
    const start = new Date(todayKey)
    start.setUTCDate(start.getUTCDate() - 29)
    const cutoff = start.toISOString().slice(0, 10)
    return rows.length &&
      !rows.some(
        (row) => row.paidDateKey >= cutoff && row.paidDateKey <= todayKey
      )
      ? "12M"
      : "30D"
  })
  const [method, setMethod] = useState("All")
  const [compare, setCompare] = useState(true)
  const methods = ["All", ...new Set(rows.map((row) => row.methodLabel).sort())]
  const report = useMemo(
    () => analyze(rows, todayKey, range, method),
    [rows, todayKey, range, method]
  )
  const filterKey = `${range}:${method}`
  const description =
    (range === "12M" ? "Last 12 months" : "Last " + parseInt(range) + " days") +
    ", " +
    (method === "All" ? "all methods" : method)
  return (
    <PageShell
      title="Revenue"
      actions={
        demo !== undefined && (
          <>
            {demo && !errorMessage && (
              <span className="text-xs font-medium text-muted-foreground">
                Simulated payments through {todayKey}
              </span>
            )}
            <nav
              aria-label="Revenue data source"
              className="flex rounded-full bg-[var(--well)] p-[3px]"
            >
              {["Live", "Demo"].map((label, i) => (
                <Link
                  key={label}
                  prefetch={false}
                  href={i ? "/revenue?demo=1" : "/revenue"}
                  aria-current={demo === Boolean(i) ? "page" : undefined}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-muted-foreground aria-[current=page]:bg-[var(--glass-3)] aria-[current=page]:text-foreground aria-[current=page]:shadow-md"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </>
        )
      }
    >
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Revenue data could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : (
        <div className="workspace-sections grid min-w-0 grid-cols-1 gap-4">
          <div className="workspace-actions flex flex-wrap items-center gap-2.5">
            <ChartSegment
              label="Date range"
              options={ranges}
              value={range}
              onChange={setRange}
            />
            {methods.length > 1 && (
              <ChartSegment
                label="Payment method"
                options={methods}
                value={method}
                onChange={setMethod}
              />
            )}
            <div className="ml-auto flex max-w-full flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <Switch
                  checked={compare}
                  onCheckedChange={setCompare}
                  className="data-checked:bg-[#2f9a7e]"
                />
                vs previous period
              </label>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() =>
                  exportTrend(report, compare, range, method, !!demo)
                }
              >
                <Download />
                Export CSV
              </Button>
            </div>
          </div>
          <Metrics filterKey={filterKey} report={report} compare={compare} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <RevenueTrend
              filterKey={filterKey}
              report={report}
              compare={compare}
              description={description}
            />
            <PaymentSplit report={report} compare={compare} />
            <Breakdowns
              report={report}
              methodNames={methods.slice(1)}
              live={demo === false}
            />
          </div>
          <Card className="gap-0 py-0">
            <OwnerRevenueTable
              rows={report.current}
              history={rows}
              demo={demo}
            />
          </Card>
        </div>
      )}
    </PageShell>
  )
}
