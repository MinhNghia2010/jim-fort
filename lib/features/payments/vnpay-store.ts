import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import type { createClient } from "@/lib/supabase/server"
import type { StoredAttempt } from "./vnpay-sandbox"

// The demo checkout has its own replacement/extension flow. A sandbox
// confirmation must not replace an existing plan or cancel PT sessions.
export async function canStartPlan(
  db:
    | Awaited<ReturnType<typeof createClient>>
    | ReturnType<typeof createAdminClient>,
  memberId: string,
  facilityId: string
) {
  const { data, error } = await db
    .from("membership_subscriptions")
    .select("id")
    .eq("facility_id", facilityId)
    .eq("member_id", memberId)
    .eq("status", "active")
    .limit(1)
  return !error && data?.length === 0
}

export async function loadAttempt(id: string): Promise<StoredAttempt | null> {
  const { data, error } = await createAdminClient()
    .from("membership_payments")
    .select("id,member_id,subscription_id,amount,status")
    .eq("id", id)
    .eq("method", "e_wallet")
    .maybeSingle()
  if (error) throw error
  return data
}

export async function settleAttempt(order: StoredAttempt, paid: boolean) {
  const db = createAdminClient()
  if (paid) {
    const { data: plan, error } = await db
      .from("membership_subscriptions")
      .select("facility_id")
      .eq("id", order.subscription_id)
      .eq("member_id", order.member_id)
      .eq("status", "pending_payment")
      .eq("final_price", order.amount)
      .maybeSingle()
    if (
      error ||
      !plan ||
      !(await canStartPlan(db, order.member_id, plan.facility_id))
    )
      throw new Error("Plan no longer eligible for sandbox checkout")
  }
  // Compare-and-set; the database verifies the final price, enforces
  // one paid row per plan and triggers activation in this same write.
  const { data, error } = await db
    .from("membership_payments")
    .update({ status: paid ? "paid" : "failed" })
    .eq("id", order.id)
    .eq("status", "pending")
    .eq("method", "e_wallet")
    .eq("member_id", order.member_id)
    .eq("subscription_id", order.subscription_id)
    .eq("amount", order.amount)
    .select("id")
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}
