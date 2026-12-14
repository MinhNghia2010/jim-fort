import { RecordsTable } from "@/components/table/RecordsTable"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"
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
  const paid = payments.filter((p) => p.status === "paid")
  const total = paid.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  return (
    <RecordsTable
      title="Payment history"
      noun="payments"
      initialSort="date_desc"
      monthLabel="Filter payments by month"
      columns={[
        { key: "method", label: "Method" },
        { key: "date", label: "Payment date" },
        { key: "status", label: "Status" },
        { key: "amount", label: "Amount", numeric: true },
      ]}
      extraFilters={[
        { label: "Failed", value: "failed" },
        { label: "Cancelled", value: "cancelled" },
      ]}
      summary={[
        {
          label: "Payments",
          tag: "all",
          caption: "All transactions",
          action: "View all",
        },
        {
          label: "Total paid",
          tag: "paid",
          value: currency.format(total),
          caption: paid.length + " completed",
          action: "View paid",
        },
        {
          label: "Pending",
          tag: "pending",
          caption: "Awaiting payment",
          action: "View pending",
        },
        {
          label: "Refunded",
          tag: "refunded",
          caption: "Returned payments",
          action: "View refunds",
        },
      ]}
      rows={payments.map((p) => {
        const when = getPaymentDate(p)
        const amount = Number(p.amount) || 0
        return {
          id: p.id,
          href: "/payments/" + p.id,
          date: when,
          tags: [p.status],
          fields: {
            method: { text: formatSubscriptionLabel(p.method) },
            date: { text: date.format(new Date(when)), sort: Date.parse(when) },
            status: {
              text: formatSubscriptionLabel(p.status),
              status: p.status,
            },
            amount: { text: currency.format(amount), sort: amount },
          },
        }
      })}
    />
  )
}
