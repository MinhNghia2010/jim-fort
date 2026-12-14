import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import Link from "next/link"
import { useMemo, useState } from "react"
import { Card, CardTitle } from "@/components/ui/card"
import { group, money, total, type Report } from "./analytics"

const swatches = [
  "bg-[#c6e7ec] text-[#264d53]",
  "bg-[#eee5c6] text-[#574d28]",
  "bg-[#efddc3] text-[#59432c]",
  "bg-[#edd8c6] text-[#563a27]",
  "bg-[#c4daef] text-[#253e58]",
  "bg-[#c6e1ee] text-[#244757]",
]

function initials(name: string) {
  const words = name.trim().split(/\s+/)
  return (
    words.length > 1
      ? words[0][0] + words[words.length - 1][0]
      : name.slice(0, 2)
  ).toUpperCase()
}

export function TopMembers({
  report,
  live,
}: {
  report: Report
  live: boolean
}) {
  const [requestedPage, setPage] = useState<number | null>(null)
  const payments = report.current
  const members = useMemo(
    () =>
      Array.from(
        group(payments, (row) => row.memberId),
        ([id, rows]) => ({
          id,
          name: rows[0].memberName,
          latestPackage: rows[0].packageName,
          count: rows.length,
          amount: total(rows),
        })
      ).sort((a, b) => b.amount - a.amount),
    [payments]
  )
  const limit = swatches.length
  const page =
    requestedPage === null || members.length <= limit
      ? null
      : Math.min(requestedPage, Math.ceil(members.length / limit) - 1)
  const start = (page ?? 0) * limit
  const peak = members[0]?.amount
  return (
    <Card className="@container gap-0 py-0 lg:col-span-7">
      <div className="flex min-h-[66px] flex-wrap items-center justify-between gap-2 px-4 py-3 @sm:px-5">
        <CardTitle>
          {page === null ? "Top paying members" : "All paying members"}
        </CardTitle>
        {members.length > limit && (
          <button
            type="button"
            className="cursor-pointer py-2 text-xs font-semibold underline decoration-foreground/20 underline-offset-4 hover:decoration-current"
            onClick={() => setPage(page === null ? 0 : null)}
          >
            {page === null ? "All members" : "Top six"}
          </button>
        )}
      </div>
      <Table
        aria-label="Members ranked by revenue"
        className="w-full table-fixed text-left text-[13.5px] wrap-anywhere tabular-nums [&_td]:px-1 [&_td]:whitespace-normal [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_thead_th]:px-1 [&_thead_th:first-child]:pl-4"
      >
        <TableHeader className="border-y bg-[var(--surface-2)] text-xs text-muted-foreground [&_th]:h-[38px] [&_th]:font-semibold">
          <TableRow>
            <TableHead
              scope="col"
              className="w-10 pr-2 pl-4 @sm:w-14 @sm:pr-4 @sm:pl-5"
            >
              #
            </TableHead>
            <TableHead scope="col">Member</TableHead>
            <TableHead
              scope="col"
              className="hidden w-[max(76px,14cqw)] pl-2 text-right @sm:table-cell"
            >
              Payments
            </TableHead>
            <TableHead
              scope="col"
              className="w-[max(105px,19cqw)] pr-4 pl-3 text-right @sm:pr-5 @lg:pr-7"
            >
              Revenue
            </TableHead>
            <TableHead scope="col" className="hidden w-[21%] @lg:table-cell">
              <span className="sr-only">Relative revenue</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y">
          {members.slice(start, start + limit).map((member, i) => {
            const rank = start + i + 1
            const bar = (
              <div
                aria-hidden
                className="h-1.5 overflow-hidden rounded-full bg-[var(--well)]"
              >
                <div
                  className={
                    "h-full origin-left rounded-full motion-safe:transition-transform motion-safe:duration-500 " +
                    (rank === 1 ? "bg-chart-1" : "bg-chart-1/35")
                  }
                  style={{
                    transform:
                      "scaleX(" + (peak ? member.amount / peak : 0) + ")",
                  }}
                />
              </div>
            )
            return (
              <TableRow key={member.id}>
                <TableCell className="pr-2 pl-4 font-semibold text-muted-foreground @sm:pr-4 @sm:pl-5">
                  {rank}
                </TableCell>
                <th scope="row" className="py-2 font-medium">
                  <div className="flex min-h-[37px] items-center gap-2.5">
                    <span
                      aria-hidden
                      className={
                        "grid size-[34px] shrink-0 place-items-center rounded-[10px] text-[11px] font-bold " +
                        swatches[i]
                      }
                    >
                      {live ? initials(member.name) : member.id.slice(-2)}
                    </span>
                    <div className="min-w-0 leading-snug wrap-anywhere">
                      <strong className="font-semibold">
                        {live ? (
                          <Link
                            href={"/members/" + member.id}
                            prefetch={false}
                            className="hover:underline"
                          >
                            {member.name}
                          </Link>
                        ) : (
                          member.name
                        )}
                      </strong>
                      <div className="text-xs text-muted-foreground">
                        <span className="sr-only">Latest paid package, </span>
                        {member.latestPackage}
                      </div>
                    </div>
                  </div>
                </th>
                <TableCell className="hidden pl-2 text-right @sm:table-cell">
                  {member.count.toLocaleString("en-US")}
                </TableCell>
                <TableCell className="pr-4 pl-3 text-right @sm:pr-5 @lg:pr-7">
                  <strong className="font-bold">{money(member.amount)}</strong>
                  <div className="text-[11px] text-muted-foreground @sm:hidden">
                    {member.count} {member.count === 1 ? "payment" : "payments"}
                  </div>
                  <div className="mt-1 @lg:hidden">{bar}</div>
                </TableCell>
                <TableCell className="hidden pr-5 @lg:table-cell">
                  {bar}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {!members.length && (
        <p className="p-5 text-muted-foreground">
          No paying members in this period.
        </p>
      )}
      {page !== null && (
        <div className="flex items-center justify-between gap-2 border-t px-4 text-xs tabular-nums">
          <button
            type="button"
            className="h-11 cursor-pointer disabled:opacity-40"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            {start + 1}–{Math.min(start + limit, members.length)} of{" "}
            {members.length.toLocaleString("en-US")}
          </span>
          <button
            type="button"
            className="h-11 cursor-pointer disabled:opacity-40"
            disabled={start + limit >= members.length}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </Card>
  )
}
