import { type EquipmentStatus } from "@/lib/owner-overview"
import { createClient } from "@/lib/supabase/server"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"

export type UserRelation = {
  full_name: string | null
  phone?: string | null
}

export type PackageRelation = {
  name: string | null
}

export type SubscriptionRecord = {
  id: string
  member_id: string
  package_id: string
  status: string
  final_price: number | string | null
  activated_at: string | null
  created_at: string
  users: UserRelation | UserRelation[] | null
  membership_packages: PackageRelation | PackageRelation[] | null
}

export type PaymentRecord = {
  amount: number | string
  status: string
  paid_at: string | null
  created_at: string
}

export type EquipmentRecord = {
  id: string
  name: string
  status: EquipmentStatus
}

export type StaffRecord = {
  id: string
  status: string
  role: string | null
}

export type FacilityPtRecord = {
  pt_id: string
}

export type FeedbackRecord = {
  id: string
  subject: string
  status: string
  rating: number | null
  manager_response: string | null
  created_at: string
  member: UserRelation | UserRelation[] | null
}

type FacilityRecord = { rooms: { count: number }[] }

export async function getManagerOverviewData(start: Date, end: Date) {
  const db = await createClient()
  const { data, error } = await db.rpc("manager_dashboard_data", {
    window_start: start.toISOString(),
    window_end: end.toISOString(),
  })
  if (error?.code === "PGRST202" || error?.code === "42883")
    return getLegacyManagerOverview(start, end)
  if (error || !data) {
    return {
      errorMessages: [error?.message ?? "Manager dashboard unavailable"],
      subscriptions: [],
      payments: [],
      equipments: [],
      staffs: [],
      pts: [],
      facilityCount: 0,
      roomCount: 0,
      unansweredFeedbacks: [],
    }
  }
  return { ...data, errorMessages: [] } as Awaited<
    ReturnType<typeof getLegacyManagerOverview>
  >
}

async function getLegacyManagerOverview(start: Date, end: Date) {
  const from = start.toISOString()
  const to = end.toISOString()
  const supabase = await createClient()
  const [
    subscriptionsResult,
    paymentsResult,
    equipmentResult,
    staffsResult,
    ptsResult,
    facilitiesResult,
    feedbackResult,
  ] = await Promise.all([
    supabase
      .from("membership_subscriptions")
      .select(
        "id, member_id, package_id, status, final_price, activated_at, created_at, users:member_id(full_name, phone), membership_packages(name)"
      )
      .order("created_at", { ascending: false }),
    fetchAllPages(
      supabase
        .from("membership_payments")
        .select("amount, status, paid_at, created_at")
        .eq("status", "paid")
        // Match the revenue chart's fallback for legacy payments without paid_at.
        .or(
          `and(paid_at.gte.${from},paid_at.lt.${to}),and(paid_at.is.null,created_at.gte.${from},created_at.lt.${to})`
        )
        .order("paid_at", { ascending: true })
        .order("id", { ascending: true })
    ),
    supabase.from("gym_equipments").select("id, name, status"),
    supabase.from("staffs").select("id, status, role"),
    supabase.from("facility_pts").select("pt_id"),
    supabase.from("gym_facilities").select("rooms(count)"),
    supabase
      .from("facility_feedbacks")
      .select(
        "id, subject, status, rating, manager_response, created_at, member:users!facility_feedbacks_member_id_fkey(full_name)"
      )
      .or("manager_response.is.null,status.in.(open,in_review)")
      .order("created_at", { ascending: false }),
  ])

  const errorMessages = [
    subscriptionsResult.error,
    paymentsResult.error,
    equipmentResult.error,
    staffsResult.error,
    ptsResult.error,
    facilitiesResult.error,
    feedbackResult.error,
  ].flatMap((error) => (error ? [error.message] : []))

  const facilities = (facilitiesResult.data ??
    []) as unknown as FacilityRecord[]
  return {
    errorMessages,
    subscriptions: (subscriptionsResult.data ??
      []) as unknown as SubscriptionRecord[],
    payments: (paymentsResult.data ?? []) as unknown as PaymentRecord[],
    equipments: (equipmentResult.data ?? []) as unknown as EquipmentRecord[],
    staffs: (staffsResult.data ?? []) as unknown as StaffRecord[],
    pts: (ptsResult.data ?? []) as unknown as FacilityPtRecord[],
    facilityCount: facilities.length,
    roomCount: facilities.reduce(
      (sum, row) => sum + (row.rooms[0]?.count ?? 0),
      0
    ),
    unansweredFeedbacks: (feedbackResult.data ??
      []) as unknown as FeedbackRecord[],
  }
}
