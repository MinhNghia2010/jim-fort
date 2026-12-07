import { StatusBadge } from "@/components/StatusBadge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

import type { MemberSubscriptionRow } from "@/lib/features/member/subscriptions/detail-data"

type MemberSubscriptionStatusCardProps = {
  subscription: MemberSubscriptionRow
}

export function MemberSubscriptionStatusCard({
  subscription,
}: MemberSubscriptionStatusCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b">
        <h2 className="font-heading text-lg font-semibold">Plan details</h2>
        <StatusBadge status={subscription.status} showDot />
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-muted-foreground">Plan type</dt>
            <dd className="font-medium">
              {subscription.has_pt_snapshot
                ? "Personal training"
                : "Gym access"}
            </dd>
          </div>
          {subscription.has_pt_snapshot ? (
            <div>
              <dt className="text-xs text-muted-foreground">
                Training sessions
              </dt>
              <dd className="font-medium">
                {subscription.session_count_snapshot ?? "Not set"}
              </dd>
            </div>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  )
}
