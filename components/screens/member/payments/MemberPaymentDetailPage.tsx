import Link from "next/link"
import { SearchX } from "lucide-react"

import { getPaymentDetailData } from "@/app/(main)/payments/data"
import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatSubscriptionLabel } from "@/lib/features/shared/subscriptions/detail-utils"

const paymentParents = {
  "/payments": "Payments",
  "/revenue": "Revenue",
  "/subscriptions": "Subscriptions",
}

interface MemberPaymentDetailPageProps {
  paymentId: string
  backHref?: keyof typeof paymentParents
  viewerLabel?: string
  canOpenSubscription?: boolean
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

function formatDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "Not recorded"
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm wrap-break-word">{value}</dd>
    </div>
  )
}

function PaymentNotFound({
  paymentId,
  backHref = "/payments",
}: MemberPaymentDetailPageProps) {
  return (
    <PageShell
      parents={[{ href: backHref, label: paymentParents[backHref] }]}
      title="Payment not found"
      description="This payment is not available from your account."
    >
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchX className="size-5 text-muted-foreground" />
            No matching payment
          </CardTitle>
          <CardDescription>
            No accessible payment matched{" "}
            <span className="wrap-anywhere text-foreground">{paymentId}</span>.
          </CardDescription>
        </CardHeader>
      </Card>
    </PageShell>
  )
}

export async function MemberPaymentDetailPage({
  paymentId,
  backHref = "/payments",
  viewerLabel = "Member",
  canOpenSubscription = true,
}: MemberPaymentDetailPageProps) {
  const payment = await getPaymentDetailData(paymentId)

  if (!payment) {
    return <PaymentNotFound paymentId={paymentId} backHref={backHref} />
  }

  return (
    <PageShell
      parents={[{ href: backHref, label: paymentParents[backHref] }]}
      eyebrow={viewerLabel}
      title="Payment detail"
      description={`Recorded ${formatDate(payment.createdAt)}`}
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-sm font-medium text-muted-foreground">
                Payment amount
              </h2>
              <p className="font-heading text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums">
                {currencyFormatter.format(payment.amount)}
              </p>
            </div>
            <StatusBadge status={payment.status} showDot />
          </CardHeader>
          <CardContent className="grid gap-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailRow
                label="Method"
                value={formatSubscriptionLabel(payment.method)}
              />
              <DetailRow label="Paid at" value={formatDate(payment.paidAt)} />
            </dl>
            <Separator />
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailRow
                label="Payer"
                value={payment.payerName ?? "Not recorded"}
              />
              <DetailRow
                label="Payer phone"
                value={payment.payerPhone ?? "Not recorded"}
              />
              <DetailRow
                label="Cardholder"
                value={payment.cardholderName ?? "Not recorded"}
              />
              <DetailRow
                label="Card"
                value={
                  payment.cardLastFour
                    ? `•••• ${payment.cardLastFour}${
                        payment.cardExpiry ? `, ${payment.cardExpiry}` : ""
                      }`
                    : "Not recorded"
                }
              />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Linked subscription</CardDescription>
            {payment.subscription ? (
              <CardTitle className="wrap-break-word">
                {payment.subscription.plan}
              </CardTitle>
            ) : null}
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            {payment.subscription ? (
              <dl className="grid grid-cols-2 items-start gap-4">
                <DetailRow
                  label="Facility"
                  value={payment.subscription.facility}
                />
                <DetailRow
                  label="Plan price"
                  value={currencyFormatter.format(
                    payment.subscription.finalPrice
                  )}
                />
                <div className="flex flex-col items-start gap-1">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Status
                  </dt>
                  <dd>
                    <StatusBadge status={payment.subscription.status} showDot />
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-muted-foreground">
                This payment has no linked subscription.
              </p>
            )}
          </CardContent>
          {payment.subscription && canOpenSubscription ? (
            <CardFooter>
              <Button asChild variant="outline">
                <Link href={`/subscriptions/${payment.subscription.id}`}>
                  Open subscription
                </Link>
              </Button>
            </CardFooter>
          ) : null}
        </Card>
      </div>
    </PageShell>
  )
}
