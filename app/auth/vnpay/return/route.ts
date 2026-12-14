import {
  sandboxConfig,
  verifyNotification,
} from "@/lib/features/payments/vnpay-sandbox"
import { withRedirectToast } from "@/lib/redirect-toast"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const config = sandboxConfig()
  if (!config) return new Response(null, { status: 404 })
  // Browser navigation never writes payment state. The receipt is protected
  // by the normal session and RLS and displays the IPN-confirmed status.
  const event = verifyNotification(new URL(request.url).searchParams, config)
  const path = event
    ? withRedirectToast(
        "/payments/" + event.id,
        event.paid
          ? "VNPay sandbox returned. Refresh if confirmation is pending."
          : "Sandbox payment was not completed.",
        event.paid ? "info" : "warning"
      )
    : withRedirectToast(
        "/payments",
        "Cannot verify the VNPay sandbox return.",
        "error"
      )
  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL(path, config.origin).href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  })
}
