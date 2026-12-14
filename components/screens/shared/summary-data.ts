import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
} from "@/components/TableMonthFilter"

// Bucket in UTC to match the directory month filter, including across January.
export function monthlyCounts<T>(
  rows: readonly T[],
  dateOf: (row: T) => string | null,
  filter: string
) {
  const month =
    filter === ALL_MONTHS_VALUE ? new Date().toISOString().slice(0, 7) : filter
  const [year, number] = month.split("-").map(Number)
  const values = [0, 0, 0, 0, 0]
  for (const row of rows) {
    const raw = dateOf(row)
    if (!raw) continue
    const date = new Date(raw)
    const offset =
      (year - date.getUTCFullYear()) * 12 + number - 1 - date.getUTCMonth()
    if (offset >= 0 && offset < values.length)
      values[values.length - 1 - offset]++
  }
  const current = values[4]
  const previous = values[3]
  return {
    month,
    label: getTableMonthFilterLabel(month),
    values,
    current,
    growth: previous
      ? Math.round(((current - previous) * 1000) / previous) / 10
      : undefined,
  }
}
