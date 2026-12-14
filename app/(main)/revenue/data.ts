import type {
  OwnerRevenuePageProps,
  RevenueHistoryRow,
} from "@/components/screens/owner/revenue/OwnerRevenuePage"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"
import { createClient } from "@/lib/supabase/server"

type UserRecord = {
  full_name: string | null
  phone: string | null
}

type PackageRecord = {
  name: string | null
}

type SubscriptionRecord = {
  id: string
  status: string
  package: PackageRecord | PackageRecord[] | null
}

type PaymentRecord = {
  id: string
  member_id: string
  amount: string | number
  method: string | null
  paid_at: string
  member: UserRecord | UserRecord[] | null
  subscription: SubscriptionRecord | SubscriptionRecord[] | null
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const paidAtFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

function toNumber(value: string | number | null | undefined) {
  const number = Number(value ?? 0)
  return Number.isFinite(number) ? number : 0
}

function getOne<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null
  }

  return value
}

function formatMethod(method: string | null) {
  if (!method) {
    return "Not recorded"
  }

  return method
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function getDateKey(value: string | Date) {
  return dateKeyFormatter.format(new Date(value))
}

function mapPayment(payment: PaymentRecord): RevenueHistoryRow {
  const member = getOne(payment.member)
  const subscription = getOne(payment.subscription)
  const membershipPackage = getOne(subscription?.package ?? null)
  const amount = toNumber(payment.amount)

  return {
    id: payment.id,
    memberId: payment.member_id,
    type: "Membership subscription",
    memberName: member?.full_name?.trim() || "Unknown member",
    memberPhone: member?.phone?.trim() || "No phone number",
    packageName: membershipPackage?.name?.trim() || "Unknown package",
    subscriptionStatus: subscription?.status ?? "unknown",
    methodLabel: formatMethod(payment.method),
    paidAt: payment.paid_at,
    paidAtLabel: paidAtFormatter.format(new Date(payment.paid_at)),
    paidDateKey: getDateKey(payment.paid_at),
    amount,
    amountLabel: currencyFormatter.format(amount),
  }
}

type DemoPayment = Pick<
  RevenueHistoryRow,
  "id" | "memberId" | "amount" | "methodLabel" | "packageName" | "paidAt"
>

function mapDemoPayment(payment: DemoPayment): RevenueHistoryRow {
  return {
    ...payment,
    type: "Membership subscription",
    memberName: "Member " + payment.memberId,
    memberPhone: "Demo member",
    subscriptionStatus: "Simulated",
    paidAtLabel: paidAtFormatter.format(new Date(payment.paidAt)),
    paidDateKey: getDateKey(payment.paidAt),
    amountLabel: currencyFormatter.format(payment.amount),
  }
}

export async function getOwnerRevenuePageData(
  demo = false
): Promise<OwnerRevenuePageProps> {
  const supabase = await createClient()

  if (demo) {
    const { data, error } = await supabase
      .from("revenue_demo_snapshots")
      .select("as_of,payments")
      .order("as_of", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error || !data) {
      return {
        rows: [],
        todayKey: getDateKey(new Date()),
        errorMessage:
          "The demo dataset is unavailable. Switch to Live to see recorded payments.",
      }
    }
    return {
      todayKey: data.as_of,
      rows: (data.payments as DemoPayment[]).map(mapDemoPayment),
    }
  }

  const paymentsQuery = supabase
    .from("membership_payments")
    .select(
      `
        id,
        member_id,
        amount,
        method,
        paid_at,
        member:users!membership_payments_member_id_fkey(
          full_name,
          phone
        ),
        subscription:membership_subscriptions!membership_payments_subscription_id_fkey(
          id,
          status,
          package:membership_packages!membership_subscriptions_package_id_fkey(
            name
          )
        )
      `
    )
    .eq("status", "paid")
    .not("paid_at", "is", null)
    .order("paid_at", { ascending: false })
    .order("id", { ascending: true })
  const { data, error } = await fetchAllPages(paymentsQuery)

  const rows = ((data ?? []) as unknown as PaymentRecord[]).map(mapPayment)
  return {
    rows,
    todayKey: getDateKey(new Date()),
    errorMessage: error?.message,
  }
}
