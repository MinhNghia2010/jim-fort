import { ReceiptText } from "lucide-react"

import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import {
  MemberPaymentsTable,
  type MemberPaymentTableRow,
} from "@/components/screens/member/payments/MemberPaymentsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"
import { createClient } from "@/lib/supabase/server"

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

export async function MemberPaymentsPage() {
  const supabase = await createClient()
  const { data, error } = await fetchAllPages(
    supabase
      .from("membership_payments")
      .select("id,amount,method,status,paid_at,created_at,subscription_id")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
  )

  const payments = (data ?? []) as unknown as MemberPaymentTableRow[]
  const paidPayments = payments.filter((payment) => payment.status === "paid")
  const totalPaid = paidPayments.reduce(
    (total, payment) => total + (Number(payment.amount) || 0),
    0
  )

  return (
    <PageShell
      title="Payments"
      description="Find payment records for your memberships."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Payments could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {payments.length ? (
        <>
          <MetricStrip
            label="Payment totals"
            items={[
              { label: "Total paid", value: currency.format(totalPaid) },
              { label: "Completed payments", value: paidPayments.length },
            ]}
          />
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="py-4">
              <h2 className="font-heading text-lg font-semibold">
                Payment history
              </h2>
            </CardHeader>
            <CardContent className="px-0">
              <MemberPaymentsTable payments={payments} />
            </CardContent>
          </Card>
        </>
      ) : !error ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptText />
            </EmptyMedia>
            <EmptyTitle>No payments yet</EmptyTitle>
            <EmptyDescription>
              Payments appear here after checkout.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
    </PageShell>
  )
}
