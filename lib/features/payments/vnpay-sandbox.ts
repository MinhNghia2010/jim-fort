import { createHmac, timingSafeEqual } from "node:crypto"
import { isIP } from "node:net"

const gateway = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"])

export function sandboxConfig() {
  const env = process.env
  const terminal = env.VNPAY_SANDBOX_TMN_CODE
  const secret = env.VNPAY_SANDBOX_HASH_SECRET
  const rate = Number(env.VNPAY_SANDBOX_VND_PER_USD)
  if (
    env.VNPAY_SANDBOX_ENABLED !== "true" ||
    !terminal ||
    !/^[a-zA-Z0-9]{8}$/.test(terminal) ||
    !secret?.trim() ||
    !env.SUPABASE_SERVICE_ROLE_KEY ||
    !Number.isSafeInteger(rate) ||
    rate <= 0
  )
    return null

  try {
    // A sandbox success activates a membership: never target a hosted database.
    const backend = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
    const site = new URL(env.VNPAY_SANDBOX_RETURN_ORIGIN ?? "")
    if (!loopback.has(backend.hostname) || !loopback.has(site.hostname))
      return null
    for (const url of [backend, site]) {
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
      )
        return null
    }
    return { terminal, secret, rate, origin: site.origin }
  } catch {
    return null
  }
}

type Config = NonNullable<ReturnType<typeof sandboxConfig>>

export type Attempt = {
  id: string
  subscription_id: string
  member_id: string
  amount: string | number
}

// GymFort stores USD. This explicit synthetic rate is NOT a live exchange rate.
export function sandboxQuote(usd: string | number, rate: number) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(usd))
  if (!match || !Number.isSafeInteger(rate) || rate <= 0) return null
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"))
  const scaled = cents * rate
  const vnd = Math.round(scaled / 100)
  if (!Number.isSafeInteger(scaled) || vnd < 1 || vnd > 9999999999) return null
  return { cents, vnd }
}

function hash(value: string, secret: string) {
  return createHmac("sha512", secret).update(value).digest("hex")
}

function canonical(params: URLSearchParams) {
  const copy = new URLSearchParams(params)
  copy.sort()
  // Match PHP urlencode used by the gateway (spaces are '+').
  return copy.toString().replaceAll("*", "%2A")
}

function localTime(date: Date) {
  return new Date(date.getTime() + 7 * 3600_000)
    .toISOString()
    .slice(0, 19)
    .replace(/\D/g, "")
}

function reference(order: Attempt, config: Config) {
  const amount = sandboxQuote(order.amount, config.rate)
  if (!amount) throw new Error("Invalid sandbox quote")
  // Bind the random attempt ID to the original member, plan and test quote.
  const tag = hash(
    [
      "GymFort",
      order.id,
      order.member_id,
      order.subscription_id,
      amount.cents,
      config.rate,
    ].join(":"),
    config.secret
  ).slice(0, 32)
  return "GF" + order.id.replaceAll("-", "") + tag
}

export function sandboxUrl(
  order: Attempt,
  config: Config,
  ip: string,
  now = new Date()
) {
  const amount = sandboxQuote(order.amount, config.rate)
  if (!amount) throw new Error("Invalid sandbox quote")
  const params = new URLSearchParams({
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: config.terminal,
    vnp_Amount: String(amount.vnd * 100),
    vnp_CurrCode: "VND",
    vnp_IpAddr: isIP(ip) ? ip : "127.0.0.1",
    vnp_Locale: "vn",
    vnp_CreateDate: localTime(now),
    vnp_ExpireDate: localTime(new Date(now.getTime() + 15 * 60_000)),
    vnp_OrderInfo: "GymFort sandbox membership",
    vnp_OrderType: "other",
    vnp_ReturnUrl: config.origin + "/auth/vnpay/return",
    vnp_TxnRef: reference(order, config),
  })
  const payload = canonical(params)
  return (
    gateway + "?" + payload + "&vnp_SecureHash=" + hash(payload, config.secret)
  )
}

export function verifyNotification(query: URLSearchParams, config: Config) {
  const params = new URLSearchParams()
  for (const [key, value] of query) {
    if (!key.startsWith("vnp_")) continue
    if (params.has(key)) return null
    params.set(key, value)
  }
  const signed = params.get("vnp_SecureHash") ?? ""
  params.delete("vnp_SecureHash")
  params.delete("vnp_SecureHashType")
  if (
    !/^[a-f0-9]{128}$/i.test(signed) ||
    !timingSafeEqual(
      Buffer.from(signed, "hex"),
      Buffer.from(hash(canonical(params), config.secret), "hex")
    )
  )
    return null

  const ref = params.get("vnp_TxnRef") ?? ""
  const amount = params.get("vnp_Amount") ?? ""
  const result = params.get("vnp_ResponseCode") ?? ""
  const status = params.get("vnp_TransactionStatus") ?? ""
  const txn = params.get("vnp_TransactionNo") ?? ""
  if (
    params.get("vnp_TmnCode") !== config.terminal ||
    (params.has("vnp_CurrCode") && params.get("vnp_CurrCode") !== "VND") ||
    !/^GF[a-f0-9]{64}$/.test(ref) ||
    !/^\d{1,12}$/.test(amount) ||
    !/^\d{2}$/.test(result) ||
    !/^\d{2}$/.test(status) ||
    !/^\d{1,15}$/.test(txn)
  )
    return null
  const paid = result === "00" && status === "00"
  if (paid && Number(txn) === 0) return null
  const id = ref
    .slice(2, 34)
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5")
  return { id, ref, amount: Number(amount), paid }
}

export type StoredAttempt = Attempt & { status: string }

export async function processIpn(
  query: URLSearchParams,
  config: Config,
  load: (id: string) => Promise<StoredAttempt | null>,
  settle: (order: StoredAttempt, paid: boolean) => Promise<boolean>
) {
  const event = verifyNotification(query, config)
  if (!event)
    return { RspCode: "97", Message: "Invalid signature or notification" }
  const order = await load(event.id)
  if (!order || order.id !== event.id || reference(order, config) !== event.ref)
    return { RspCode: "01", Message: "Order not found" }
  const amount = sandboxQuote(order.amount, config.rate)
  if (!amount || amount.vnd * 100 !== event.amount)
    return { RspCode: "04", Message: "Invalid amount" }
  if (order.status !== "pending" || !(await settle(order, event.paid)))
    return { RspCode: "02", Message: "Order already confirmed" }
  return { RspCode: "00", Message: "Confirm success" }
}
