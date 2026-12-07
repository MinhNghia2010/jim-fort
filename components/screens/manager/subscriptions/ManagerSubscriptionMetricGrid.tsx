import { MetricStrip } from "@/components/MetricStrip"
import type { SubscriptionRow } from "@/lib/features/manager/subscriptions/detail-data"
import {
  getManagerSubscriptionPlanType,
  getManagerSubscriptionTermLabel,
} from "@/lib/features/manager/subscriptions/detail-utils"
import {
  formatSubscriptionDate,
  formatSubscriptionLabel,
  formatSubscriptionMoney,
} from "@/lib/features/shared/subscriptions/detail-utils"

type ManagerSubscriptionMetricGridProps = {
  subscription: SubscriptionRow
}

export function ManagerSubscriptionMetricGrid({
  subscription,
}: ManagerSubscriptionMetricGridProps) {
  return (
    <MetricStrip
      label="Subscription summary"
      items={[
        {
          label: "Status",
          value: formatSubscriptionLabel(subscription.status),
        },
        {
          label: "Final price",
          value: formatSubscriptionMoney(subscription.final_price),
        },
        {
          label: "Plan type",
          value: getManagerSubscriptionPlanType(subscription),
          description: getManagerSubscriptionTermLabel(subscription),
        },
        {
          label: "Created",
          value: formatSubscriptionDate(subscription.created_at),
        },
      ]}
    />
  )
}
