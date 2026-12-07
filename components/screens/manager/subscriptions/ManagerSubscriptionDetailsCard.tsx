import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { SubscriptionRow } from "@/lib/features/manager/subscriptions/detail-data"
import { formatSubscriptionDate } from "@/lib/features/shared/subscriptions/detail-utils"

type ManagerSubscriptionDetailsCardProps = {
  planDescription?: string | null
  subscription: SubscriptionRow
}

export function ManagerSubscriptionDetailsCard({
  planDescription,
  subscription,
}: ManagerSubscriptionDetailsCardProps) {
  const lifecycleDates = [
    { label: "Started", value: subscription.starts_at },
    { label: "Expires", value: subscription.expires_at },
    { label: "Activated", value: subscription.activated_at },
    { label: "Cancelled", value: subscription.cancelled_at },
    { label: "Updated", value: subscription.updated_at },
  ]

  return (
    <Card className="min-w-0">
      <CardHeader className="border-b">
        <CardTitle role="heading" aria-level={2}>
          Membership lifecycle
        </CardTitle>
        {planDescription ? (
          <CardDescription className="wrap-anywhere">
            {planDescription}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-4">
        <dl className="divide-y">
          {lifecycleDates.map(({ label, value }) => (
            <div
              key={label}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{formatSubscriptionDate(value)}</dd>
            </div>
          ))}
        </dl>

        {subscription.cancelled_reason ? (
          <div className="border-t pt-4">
            <h3 className="font-medium">Cancellation reason</h3>
            <p className="mt-1 wrap-anywhere text-muted-foreground">
              {subscription.cancelled_reason}
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
