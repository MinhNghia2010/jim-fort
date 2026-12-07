import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { SubscriptionSummaryRow } from "@/components/screens/shared/subscriptions/SubscriptionInfoRows"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { SubscriptionRow } from "@/lib/features/manager/subscriptions/detail-data"
import { formatSubscriptionMoney } from "@/lib/features/shared/subscriptions/detail-utils"

type ManagerSubscriptionSideCardsProps = {
  facilityAddress: string
  facilityName: string
  facilityPhone: string
  memberName: string
  memberPhone: string
  subscription: SubscriptionRow
}

export function ManagerSubscriptionSideCards({
  facilityAddress,
  facilityName,
  facilityPhone,
  memberName,
  memberPhone,
  subscription,
}: ManagerSubscriptionSideCardsProps) {
  return (
    <div className="grid min-w-0 content-start gap-4">
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Price breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <SubscriptionSummaryRow
            label="Base price"
            value={formatSubscriptionMoney(subscription.base_price)}
          />
          <SubscriptionSummaryRow
            label="Discount"
            value={formatSubscriptionMoney(subscription.discount_amount)}
          />
          <Separator />
          <SubscriptionSummaryRow
            label="Final price"
            value={formatSubscriptionMoney(subscription.final_price)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle role="heading" aria-level={2}>
            Member and facility
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">
              Member
            </h3>
            <p className="text-sm font-medium wrap-anywhere">{memberName}</p>
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {memberPhone}
            </p>
            <Button asChild variant="outline" className="mt-1 w-fit">
              <Link href={`/members/${subscription.member_id}`}>
                View member
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <Separator />
          <div className="grid gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">
              Facility
            </h3>
            <p className="text-sm font-medium wrap-anywhere">{facilityName}</p>
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {facilityPhone}
            </p>
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {facilityAddress}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
