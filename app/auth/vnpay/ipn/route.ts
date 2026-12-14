import {
  processIpn,
  sandboxConfig,
} from "@/lib/features/payments/vnpay-sandbox"
import { loadAttempt, settleAttempt } from "@/lib/features/payments/vnpay-store"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const config = sandboxConfig()
  if (!config) return new Response(null, { status: 404 })
  const headers = { "Cache-Control": "no-store" }
  try {
    const result = await processIpn(
      new URL(request.url).searchParams,
      config,
      loadAttempt,
      settleAttempt
    )
    return Response.json(result, { headers })
  } catch {
    // Let VNPay retry. Never echo the signed query, customer data or DB errors.
    return Response.json(
      { RspCode: "99", Message: "Unable to confirm" },
      { headers }
    )
  }
}
