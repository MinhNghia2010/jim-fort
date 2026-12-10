export interface CsvColumn<TRow> {
  header: string
  value: (row: TRow) => string | number | boolean | null | undefined
}

/**
 * Quotes a cell when needed. Text that a spreadsheet would run as a formula
 * (starting with = + - @) gets a leading apostrophe so it stays plain text.
 */
function escapeCell(value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined) return ""

  let text = String(value)

  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`
  }

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv<TRow>(
  rows: readonly TRow[],
  columns: readonly CsvColumn<TRow>[]
) {
  const lines = [
    columns.map((column) => escapeCell(column.header)),
    ...rows.map((row) =>
      columns.map((column) => escapeCell(column.value(row)))
    ),
  ]

  return lines.map((cells) => cells.join(",")).join("\r\n")
}

/** `members-2026-12-10.csv` */
export function csvFilename(name: string, date = new Date()) {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")

  return `${name}-${day}.csv`
}

/** Saves the CSV in the browser. The BOM makes Excel read UTF-8 names right. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = filename
  link.style.display = "none"
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
