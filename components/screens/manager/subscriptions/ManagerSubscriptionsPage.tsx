import {
  SubscriptionsContent,
  type SubscriptionRow,
} from "@/components/screens/shared/subscriptions/SubscriptionsContent"
import { createClient } from "@/lib/supabase/server"

export async function ManagerSubscriptionsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id,status,expires_at,final_price,has_pt_snapshot,created_at,membership_packages(name),gym_facilities(name),users:member_id(full_name)"
    )
    .order("created_at", { ascending: false })

  const subscriptions = (data ?? []) as unknown as SubscriptionRow[]
  return (
    <SubscriptionsContent
      subscriptions={subscriptions}
      error={error?.message}
      role="manager"
    />
  )
}
