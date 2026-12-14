import { startSandboxCheckout } from "@/app/auth/vnpay/checkout"
import { MemberActionForm } from "@/components/screens/member/MemberActionForm"
import {
  sandboxConfig,
  sandboxQuote,
} from "@/lib/features/payments/vnpay-sandbox"
import { canStartPlan } from "@/lib/features/payments/vnpay-store"
import { createClient } from "@/lib/supabase/server"
import type { MemberSubscriptionRow } from "@/lib/features/member/subscriptions/detail-data"

export async function VnpaySandboxCheckout({
  subscription,
}: {
  subscription: MemberSubscriptionRow
}) {
  const config = sandboxConfig()
  if (!config) return null
  const quote = sandboxQuote(subscription.final_price, config.rate)
  if (
    !quote ||
    !(await canStartPlan(
      await createClient(),
      subscription.member_id,
      subscription.facility_id
    ))
  )
    return null
  return (
    <section className="grid gap-3 rounded-xl border p-4 lg:col-span-2">
      <h2 className="font-semibold">VNPay sandbox</h2>
      <MemberActionForm
        action={startSandboxCheckout}
        buttonVariant="outline"
        submitLabel={`Test VNPay · ${quote.vnd.toLocaleString("en-US")} VND`}
        pendingLabel="Redirecting"
      >
        <p className="text-sm text-muted-foreground">
          Test only. No real charge. This uses a fixed demo rate of{" "}
          {config.rate.toLocaleString("en-US")} VND per USD. Use sandbox
          credentials on VNPay, not the card fields above.
        </p>
        <input type="hidden" name="subscriptionId" value={subscription.id} />
        <input type="hidden" name="displayedVnd" value={quote.vnd} />
      </MemberActionForm>
    </section>
  )
}
