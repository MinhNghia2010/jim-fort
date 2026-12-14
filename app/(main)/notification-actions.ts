import "server-only"

import { getEquipmentLinks } from "@/app/(main)/facility/data"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { createClient } from "@/lib/supabase/server"

export type AppNotificationKind =
  | "signup"
  | "trainer"
  | "feedback"
  | "equipment"
  | "payment"
  | "expiring"
  | "session"
  | "reply"

export interface AppNotification {
  /** Stable across loads, so read state can be remembered per id. */
  id: string
  kind: AppNotificationKind
  title: string
  detail?: string
  href: string
  /** ISO time the notification is about. */
  at: string
}

type Relation<T> = T | T[] | null

function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value
}

const DAY = 24 * 60 * 60 * 1000
const LIMIT = 8

function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY).toISOString()
}

type Supabase = Awaited<ReturnType<typeof createClient>>

async function openFeedback(supabase: Supabase): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("facility_feedbacks")
    .select(
      "id, subject, rating, created_at, member:users!facility_feedbacks_member_id_fkey(full_name)"
    )
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(LIMIT)
    .abortSignal(AbortSignal.timeout(5000))

  if (error) throw error

  return (
    data as unknown as Array<{
      id: string
      subject: string
      rating: number | null
      created_at: string
      member: Relation<{ full_name: string | null }>
    }>
  ).map((row) => ({
    id: `feedback-${row.id}`,
    kind: "feedback",
    title: `New feedback: “${row.subject}”`,
    detail: [
      one(row.member)?.full_name,
      row.rating ? `${row.rating}/5 stars` : null,
    ]
      .filter(Boolean)
      .join(" · "),
    href: `/feedback/${row.id}`,
    at: row.created_at,
  }))
}

async function equipmentIssues(supabase: Supabase): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("equipment_issue_reports")
    .select(
      "id, new_status, issue, created_at, equipment:gym_equipments(id, name, equipment_code, room_id, facility_id)"
    )
    .gte("created_at", daysFromNow(-30))
    .order("created_at", { ascending: false })
    .limit(LIMIT)
    .abortSignal(AbortSignal.timeout(5000))

  if (error) throw error

  const reports = data as unknown as Array<{
    id: string
    new_status: string
    issue: string | null
    created_at: string
    equipment: Relation<{
      id: string
      name: string
      equipment_code: string | null
      room_id: string | null
      facility_id: string
    }>
  }>
  const links = await getEquipmentLinks(
    reports.flatMap((row) => {
      const equipment = one(row.equipment)
      return equipment ? [equipment] : []
    })
  )
  return reports.map((row) => {
    const equipment = one(row.equipment)

    return {
      id: `equipment-${row.id}`,
      kind: "equipment",
      title: `${equipment?.name ?? "Equipment"} marked ${row.new_status}`,
      detail: row.issue ?? undefined,
      href: (equipment && links.get(equipment.id)) || "/facility",
      at: row.created_at,
    }
  })
}

async function trainerSetupRequests(
  supabase: Supabase
): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id, created_at, users:member_id(full_name), membership_packages(name)"
    )
    .eq("status", "pending_pt_setup")
    .order("created_at", { ascending: false })
    .limit(LIMIT)
    .abortSignal(AbortSignal.timeout(5000))

  if (error) throw error

  return (
    data as unknown as Array<{
      id: string
      created_at: string
      users: Relation<{ full_name: string | null }>
      membership_packages: Relation<{ name: string | null }>
    }>
  ).map((row) => ({
    id: `trainer-setup-${row.id}`,
    kind: "trainer",
    title: `Assign a trainer for ${one(row.users)?.full_name ?? "a member"}`,
    detail: one(row.membership_packages)?.name ?? undefined,
    href: `/request/${row.id}`,
    at: row.created_at,
  }))
}

async function recentSignups(supabase: Supabase): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("membership_subscriptions")
    .select(
      "id, member_id, created_at, users:member_id(full_name), membership_packages(name)"
    )
    .gte("created_at", daysFromNow(-14))
    .order("created_at", { ascending: false })
    .limit(LIMIT)
    .abortSignal(AbortSignal.timeout(5000))

  if (error) throw error

  return (
    data as unknown as Array<{
      id: string
      member_id: string
      created_at: string
      users: Relation<{ full_name: string | null }>
      membership_packages: Relation<{ name: string | null }>
    }>
  ).map((row) => ({
    id: `signup-${row.id}`,
    kind: "signup",
    title: `New sign-up: ${one(row.users)?.full_name ?? "a member"}`,
    detail: one(row.membership_packages)?.name ?? undefined,
    href: `/members/${row.member_id}`,
    at: row.created_at,
  }))
}

async function memberNotifications(
  supabase: Supabase,
  memberId: string
): Promise<AppNotification[]> {
  const now = new Date().toISOString()
  const [subscriptions, assignments, sessions, replies] = await Promise.all([
    supabase
      .from("membership_subscriptions")
      .select("id, status, created_at, expires_at, membership_packages(name)")
      .eq("member_id", memberId)
      .or(
        `status.eq.pending_payment,and(status.eq.active,expires_at.gte."${now}",expires_at.lte."${daysFromNow(7)}")`
      )
      .limit(LIMIT),
    supabase
      .from("membership_pt_assignments")
      .select("id, subscription_id, assigned_at, pt:pt_id(full_name)")
      .eq("status", "pending_member_decision")
      .limit(LIMIT),
    supabase
      .from("membership_pt_sessions")
      .select("id, starts_at, pt:pt_id(full_name)")
      .eq("member_id", memberId)
      .in("status", ["scheduled", "rescheduled"])
      .gte("starts_at", now)
      .lte("starts_at", daysFromNow(2))
      .order("starts_at")
      .limit(LIMIT),
    supabase
      .from("facility_feedbacks")
      .select("id, subject, responded_at")
      .eq("member_id", memberId)
      .gte("responded_at", daysFromNow(-30))
      .order("responded_at", { ascending: false })
      .limit(LIMIT),
  ])

  const items: AppNotification[] = []

  for (const row of (subscriptions.data ?? []) as unknown as Array<{
    id: string
    status: string
    created_at: string
    expires_at: string | null
    membership_packages: Relation<{ name: string | null }>
  }>) {
    const plan = one(row.membership_packages)?.name ?? "your plan"

    if (row.status === "pending_payment") {
      items.push({
        id: `payment-${row.id}`,
        kind: "payment",
        title: `Complete payment for ${plan}`,
        detail: "Your membership starts once it is paid.",
        href: `/subscriptions/${row.id}`,
        at: row.created_at,
      })
    } else if (row.expires_at) {
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(row.expires_at).getTime() - Date.now()) / DAY)
      )

      items.push({
        id: `expiring-${row.id}`,
        kind: "expiring",
        title:
          daysLeft <= 1
            ? `${plan} ends tomorrow`
            : `${plan} ends in ${daysLeft} days`,
        detail: "Renew to keep your access.",
        href: `/subscriptions/${row.id}`,
        at: new Date(
          new Date(row.expires_at).getTime() - 7 * DAY
        ).toISOString(),
      })
    }
  }

  for (const row of (assignments.data ?? []) as unknown as Array<{
    id: string
    subscription_id: string
    assigned_at: string
    pt: Relation<{ full_name: string | null }>
  }>) {
    items.push({
      id: `trainer-${row.id}`,
      kind: "trainer",
      title: `Review your trainer: ${one(row.pt)?.full_name ?? "new trainer"}`,
      detail: "Accept or decline the trainer your gym picked.",
      href: `/subscriptions/${row.subscription_id}`,
      at: row.assigned_at,
    })
  }

  for (const row of (sessions.data ?? []) as unknown as Array<{
    id: string
    starts_at: string
    pt: Relation<{ full_name: string | null }>
  }>) {
    items.push({
      id: `session-${row.id}`,
      kind: "session",
      title: "Upcoming training session",
      detail: one(row.pt)?.full_name ?? undefined,
      href: "/schedule",
      at: row.starts_at,
    })
  }

  for (const row of (replies.data ?? []) as unknown as Array<{
    id: string
    subject: string
    responded_at: string
  }>) {
    items.push({
      id: `reply-${row.id}`,
      kind: "reply",
      title: `The gym replied to “${row.subject}”`,
      href: "/feedback",
      at: row.responded_at,
    })
  }

  const failed = [subscriptions, assignments, sessions, replies].find(
    (result) => result.error
  )
  if (failed?.error && !items.length) throw failed.error

  return items
}

/**
 * Things the signed-in owner, manager or member should look at, built from
 * existing records. Trainers have their own realtime schedule notifications.
 */
export async function getNotifications(): Promise<AppNotification[]> {
  const user = await getAuthenticatedUser()
  const supabase = await createClient()

  const sources: Array<Promise<AppNotification[]>> =
    user.role === "owner"
      ? [
          recentSignups(supabase),
          openFeedback(supabase),
          equipmentIssues(supabase),
        ]
      : user.role === "manager"
        ? [
            trainerSetupRequests(supabase),
            openFeedback(supabase),
            equipmentIssues(supabase),
          ]
        : user.role === "member"
          ? [memberNotifications(supabase, user.id)]
          : []

  const results = await Promise.allSettled(sources)
  const failures = results.filter((result) => result.status === "rejected")

  for (const failure of failures) {
    console.error("Notification source failed", failure.reason)
  }

  if (sources.length && failures.length === sources.length) {
    throw new Error("Notifications could not be loaded")
  }

  return results
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .sort((first, second) => second.at.localeCompare(first.at))
    .slice(0, 20)
}
