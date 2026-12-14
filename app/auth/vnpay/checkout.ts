"use server"

import { randomUUID } from "node:crypto"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { canStartPlan } from "@/lib/features/payments/vnpay-store"
import {
  sandboxConfig,
  sandboxQuote,
  sandboxUrl,
} from "@/lib/features/payments/vnpay-sandbox"

export async function startSandboxCheckout(
  _state: { error?: string },
  form: FormData
): Promise<{ error?: string }> {
  const config = sandboxConfig()
  if (!config) return { error: "VNPay sandbox is not configured." }
  const db = await createClient()
  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser()
  if (userError || !user || user.app_metadata.app_role !== "member")
    return { error: "Sign in as a member to continue." }

  const { data: plan, error } = await db
    .from("membership_subscriptions")
    .select("id,facility_id,final_price")
    .eq("id", String(form.get("subscriptionId") ?? ""))
    .eq("member_id", user.id)
    .eq("status", "pending_payment")
    .maybeSingle()
  if (error || !plan || !(await canStartPlan(db, user.id, plan.facility_id)))
    return { error: "Sandbox checkout is only available for new memberships." }

  // Never take an amount from the browser. Reject a stale voucher/quote.
  const quote = sandboxQuote(plan.final_price, config.rate)
  if (!quote || String(quote.vnd) !== form.get("displayedVnd"))
    return { error: "The total changed. Refresh and review your new quote." }
  const order = {
    id: randomUUID(),
    member_id: user.id,
    subscription_id: plan.id,
    amount: plan.final_price,
  }
  const ip =
    (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? ""
  const url = sandboxUrl(order, config, ip)
  const { error: insertError } = await db
    .from("membership_payments")
    .insert({ ...order, method: "e_wallet", status: "pending" })
  if (insertError)
    return { error: "Could not start VNPay sandbox. Please try again." }
  redirect(url)
}
