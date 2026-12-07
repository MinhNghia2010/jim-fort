import { StatusBadge } from "@/components/StatusBadge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { PaymentRow } from "@/lib/features/manager/subscriptions/detail-data"
import {
  formatSubscriptionDate,
  formatSubscriptionLabel,
  formatSubscriptionMoney,
} from "@/lib/features/shared/subscriptions/detail-utils"

type ManagerSubscriptionPaymentHistoryCardProps = {
  payments: PaymentRow[]
  totalPaid: number
}

export function ManagerSubscriptionPaymentHistoryCard({
  payments,
  totalPaid,
}: ManagerSubscriptionPaymentHistoryCardProps) {
  return (
    <Card className="min-w-0 gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle role="heading" aria-level={2}>
          Payment history
        </CardTitle>
        {payments.length ? (
          <CardDescription>
            {formatSubscriptionMoney(totalPaid)} paid
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="px-0">
        {payments.length ? (
          <ul role="list" className="divide-y">
            {payments.map((payment) => {
              const date = payment.paid_at ?? payment.created_at

              return (
                <li
                  key={payment.id}
                  className="grid min-w-0 gap-2 px-4 py-4 sm:px-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold tabular-nums">
                      {formatSubscriptionMoney(payment.amount)}
                    </p>
                    <StatusBadge status={payment.status} showDot />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <p>{formatSubscriptionLabel(payment.method)}</p>
                    <time dateTime={date}>{formatSubscriptionDate(date)}</time>
                  </div>
                  <p className="text-sm wrap-anywhere text-muted-foreground">
                    {payment.payer_name ??
                      payment.cardholder_name ??
                      "No payer name"}
                    {payment.payer_phone ? ` · ${payment.payer_phone}` : ""}
                    {payment.card_last_four
                      ? ` · Card ending ${payment.card_last_four}${
                          payment.card_expiry
                            ? `, expires ${payment.card_expiry}`
                            : ""
                        }`
                      : ""}
                  </p>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-4 py-4 text-sm text-muted-foreground sm:px-6">
            No payment attempts have been recorded.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
