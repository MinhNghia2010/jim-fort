import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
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
          <Table aria-label="Payment history" className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead>Payment</TableHead>
                <TableHead className="w-[38%]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => {
                const date = payment.paid_at ?? payment.created_at
                return (
                  <TableRow key={payment.id}>
                    <TableCell className="wrap-anywhere whitespace-normal">
                      <p className="font-semibold">
                        {formatSubscriptionMoney(payment.amount)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatSubscriptionLabel(payment.method)} ·{" "}
                        <time dateTime={date}>
                          {formatSubscriptionDate(date)}
                        </time>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {" "}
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
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <StatusBadge
                        className="whitespace-normal"
                        status={payment.status}
                        showDot
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : (
          <p className="px-4 py-4 text-sm text-muted-foreground sm:px-6">
            No payment attempts have been recorded.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
