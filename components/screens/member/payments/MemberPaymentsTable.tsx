"use client"

import Link from "next/link"
import { ReceiptText } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"
import { useState } from "react"

export type MemberPaymentTableRow = {
  id: string
  amount: number | string
  method: string | null
  status: string
  paid_at: string | null
  created_at: string
  subscription_id: string
}

interface MemberPaymentsTableProps {
  payments: readonly MemberPaymentTableRow[]
}

const appTimeZone = "Asia/Ho_Chi_Minh"

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: appTimeZone,
})

function getPaymentDate(payment: MemberPaymentTableRow) {
  return payment.paid_at ?? payment.created_at
}

export function MemberPaymentsTable({ payments }: MemberPaymentsTableProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const monthFilterOptions = getTableMonthFilterOptions(
    payments,
    getPaymentDate,
    appTimeZone
  )
  const filteredPayments = payments.filter((payment) =>
    matchesTableMonthFilter(getPaymentDate(payment), monthFilter, appTimeZone)
  )

  return (
    <>
      <div className="flex flex-col gap-2 border-y px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span
          className="text-sm text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {filteredPayments.length}{" "}
          {filteredPayments.length === 1 ? "payment" : "payments"}
        </span>
        <TableMonthFilter
          value={monthFilter}
          options={monthFilterOptions}
          onValueChange={setMonthFilter}
          label="Filter payments by month"
        />
      </div>
      {filteredPayments.length ? (
        <ul className="divide-y divide-border">
          {filteredPayments.map((payment) => {
            const amount = currency.format(Number(payment.amount) || 0)
            const paymentDate = getPaymentDate(payment)
            const formattedDate = date.format(new Date(paymentDate))

            return (
              <li
                key={payment.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_6rem_auto] sm:gap-x-5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-semibold tabular-nums">{amount}</p>
                  <p className="text-xs wrap-break-word text-muted-foreground">
                    {formatSubscriptionLabel(payment.method)} ·{" "}
                    <time dateTime={paymentDate}>{formattedDate}</time>
                  </p>
                </div>
                <div className="justify-self-end sm:justify-self-start">
                  <StatusBadge status={payment.status} showDot />
                </div>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="col-span-full mt-1 w-fit sm:col-span-1 sm:mt-0"
                >
                  <Link
                    href={`/payments/${payment.id}`}
                    aria-label={`View payment of ${amount} on ${formattedDate}`}
                  >
                    View payment
                  </Link>
                </Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptText />
            </EmptyMedia>
            <EmptyTitle>No payments found</EmptyTitle>
            <EmptyDescription>
              Choose a different month to view payment records.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </>
  )
}
