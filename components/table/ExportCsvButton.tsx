"use client"

import { Download } from "lucide-react"
import { toast } from "sonner"

import { TableActionButton } from "@/components/TableActionButton"
import { csvFilename, downloadCsv, toCsv, type CsvColumn } from "@/lib/csv"

interface ExportCsvButtonProps<TRow> {
  /** File name without the date or extension, e.g. "members". */
  name: string
  /** What one row is called in the toast, plural, e.g. "members". */
  noun: string
  rows: readonly TRow[]
  columns: readonly CsvColumn<TRow>[]
}

/** Exports exactly the rows the table currently shows, across all pages. */
export function ExportCsvButton<TRow>({
  name,
  noun,
  rows,
  columns,
}: ExportCsvButtonProps<TRow>) {
  function handleExport() {
    downloadCsv(csvFilename(name), toCsv(rows, columns))
    toast.success(`Exported ${rows.length} ${noun} to CSV`)
  }

  return (
    <TableActionButton
      tone="edit"
      onClick={handleExport}
      disabled={!rows.length}
      aria-label={`Export ${rows.length} ${noun} to CSV`}
    >
      <Download data-icon="inline-start" />
      Export CSV
    </TableActionButton>
  )
}
