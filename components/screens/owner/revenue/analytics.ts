import type { RevenueHistoryRow } from "./OwnerRevenuePage"

export const ranges = ["7D", "30D", "90D", "12M"] as const
export type Range = (typeof ranges)[number]
export type Rows = readonly RevenueHistoryRow[]
export const money = (value: number, cents = false) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents ? 2 : 0,
  })
export const percent = (value: number, total: number) =>
  total ? Math.round((100 * value) / total) + "%" : "—"
const hourFormat = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Ho_Chi_Minh",
})

export function group(rows: Rows, key: (row: RevenueHistoryRow) => string) {
  const groups = new Map<string, RevenueHistoryRow[]>()
  for (const row of rows) {
    const name = key(row)
    const list = groups.get(name)
    if (list) list.push(row)
    else groups.set(name, [row])
  }
  return groups
}

export function total(rows: Rows) {
  return rows.reduce((sum, row) => sum + row.amount, 0)
}

export function ranked(rows: Rows, key: (row: RevenueHistoryRow) => string) {
  return Array.from(group(rows, key), ([name, items]) => ({
    name,
    count: items.length,
    amount: total(items),
  })).sort((a, b) => b.amount - a.amount)
}

export function timing(rows: Rows, hourly: boolean) {
  const values = Array<number>(hourly ? 24 : 7).fill(0)
  for (const row of rows) {
    const index = hourly
      ? Number(hourFormat.format(new Date(row.paidAt)))
      : (new Date(row.paidDateKey).getUTCDay() + 6) % 7
    values[index] += row.amount
  }
  return values
}

export function analyze(
  rows: Rows,
  todayKey: string,
  range: Range,
  method: string
) {
  const monthly = range === "12M"
  const length = monthly ? 12 : parseInt(range)
  const today = new Date(todayKey)
  const label = new Intl.DateTimeFormat("en-US", {
    month: "short",
    ...(monthly ? { year: "2-digit" } : { day: "numeric" }),
    timeZone: "UTC",
  })
  function bucket(offset: number) {
    const date = new Date(today)
    if (monthly) date.setUTCMonth(date.getUTCMonth() + offset, 1)
    else date.setUTCDate(date.getUTCDate() + offset)
    return {
      key: date.toISOString().slice(0, monthly ? 7 : 10),
      label: label.format(date),
    }
  }
  // Determine the first paid transaction across all methods and all dates.
  const first = new Map<string, RevenueHistoryRow>()
  for (const row of rows) {
    const existing = first.get(row.memberId)
    if (!existing || Date.parse(row.paidAt) < Date.parse(existing.paidAt))
      first.set(row.memberId, row)
  }
  const isFirst = (row: RevenueHistoryRow) => first.get(row.memberId) === row
  const scoped = rows.filter(
    (row) =>
      row.paidDateKey <= todayKey &&
      (method === "All" || row.methodLabel === method)
  )
  const groups = group(scoped, (row) =>
    row.paidDateKey.slice(0, monthly ? 7 : 10)
  )
  function metrics(items: Rows) {
    const amount = total(items)
    const members = new Set(items.map((row) => row.memberId)).size
    const repeat = items.filter((row) => !isFirst(row))
    return [
      amount,
      items.length,
      items.length ? amount / items.length : 0,
      members,
      items.length ? (100 * repeat.length) / items.length : 0,
    ]
  }
  const series = Array.from({ length }, (_, index) => {
    const now = bucket(index - length + 1)
    const before = bucket(index - 2 * length + 1)
    const values = metrics(groups.get(now.key) ?? [])
    return {
      ...now,
      previousKey: before.key,
      values,
      revenue: values[0],
      previous: total(groups.get(before.key) ?? []),
    }
  })
  const current = scoped.filter((row) => row.paidDateKey >= series[0].key)
  const previous = scoped.filter(
    (row) =>
      row.paidDateKey >= series[0].previousKey &&
      row.paidDateKey < series[0].key
  )
  const split = ["First payments", "Repeat payments"].map((name, i) => {
    const match = (row: RevenueHistoryRow) => isFirst(row) === (i === 0)
    const items = current.filter(match)
    return {
      name,
      count: items.length,
      amount: total(items),
      previous: total(previous.filter(match)),
    }
  })
  return {
    current,
    series,
    split,
    values: metrics(current),
    before: metrics(previous),
    packages: ranked(current, (row) => row.packageName),
    methods: ranked(current, (row) => row.methodLabel),
  }
}
export type Report = ReturnType<typeof analyze>
