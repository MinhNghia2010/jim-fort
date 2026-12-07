import { StatusBadge } from "@/components/StatusBadge"
import { SubscriptionSummaryRow } from "@/components/screens/shared/subscriptions/SubscriptionInfoRows"
import { formatSubscriptionMoney } from "@/lib/features/shared/subscriptions/detail-utils"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import type { MemberSubscriptionRow } from "@/lib/features/member/subscriptions/detail-data"

type MemberPaymentSummaryCardProps = {
  subscription: MemberSubscriptionRow
  actions?: React.ReactNode
}

export function MemberPaymentSummaryCard({
  actions,
  subscription,
}: MemberPaymentSummaryCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>Payment summary</CardTitle>
          {actions ? (
            <CardDescription className="wrap-break-word">
              {subscription.membership_packages?.name ?? "Membership"}
            </CardDescription>
          ) : null}
        </div>
        {actions ? <StatusBadge status={subscription.status} showDot /> : null}
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <SubscriptionSummaryRow
          label="Plan price"
          value={formatSubscriptionMoney(subscription.base_price)}
        />
        <SubscriptionSummaryRow
          label="Discount"
          value={formatSubscriptionMoney(subscription.discount_amount)}
        />
        <div className="flex items-center justify-between gap-4 border-t pt-3 text-base">
          <span className="font-medium">Total</span>
          <span className="text-xl font-semibold tabular-nums">
            {formatSubscriptionMoney(subscription.final_price)}
          </span>
        </div>
      </CardContent>
      {actions ? <CardFooter className="block">{actions}</CardFooter> : null}
    </Card>
  )
}
