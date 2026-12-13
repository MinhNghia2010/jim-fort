"use server"

import { getEquipmentHref } from "@/app/(main)/facility/data"
import { getMembersPageData } from "@/app/(main)/members/data"
import {
  getManagerStaffPageData,
  getOwnerStaffPageData,
} from "@/app/(main)/staffs/data"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { createClient } from "@/lib/supabase/server"

export type CommandRecordGroup =
  | "Members"
  | "Staff"
  | "Plans"
  | "Vouchers"
  | "Equipment"
  | "Feedback"
  | "Trainers"

export interface CommandRecord {
  id: string
  group: CommandRecordGroup
  label: string
  hint?: string
  href: string
}

const MAX_PER_GROUP = 300

type Relation<T> = T | T[] | null

function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function joinHint(...parts: Array<string | null | undefined>) {
  return parts.filter(Boolean).join(" · ") || undefined
}

async function memberRecords(): Promise<CommandRecord[]> {
  const members = await getMembersPageData()

  return members.map((member) => ({
    id: `member-${member.id}`,
    group: "Members",
    label: member.name,
    hint: joinHint(member.plan, member.phone),
    href: `/members/${member.id}`,
  }))
}

async function staffRecords(role: "owner" | "manager") {
  const staffs =
    role === "owner"
      ? await getOwnerStaffPageData()
      : await getManagerStaffPageData()

  return staffs.map<CommandRecord>((staff) => ({
    id: `staff-${staff.id}`,
    group: "Staff",
    label: staff.name,
    hint: joinHint(staff.role, staff.phone),
    href: `/staffs/${staff.id}`,
  }))
}

async function planRecords(): Promise<CommandRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("membership_packages")
    .select("id, name, status")
    .order("name")
    .limit(MAX_PER_GROUP)

  if (error) throw error

  return data.map((plan) => ({
    id: `plan-${plan.id}`,
    group: "Plans",
    label: plan.name,
    hint: plan.status === "active" ? undefined : plan.status,
    href: "/memberships",
  }))
}

async function voucherRecords(): Promise<CommandRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("vouchers")
    .select("code, status")
    .order("code")
    .limit(MAX_PER_GROUP)

  if (error) throw error

  return data.map((voucher) => ({
    id: `voucher-${voucher.code}`,
    group: "Vouchers",
    label: voucher.code,
    hint: voucher.status,
    href: `/voucher/${encodeURIComponent(voucher.code)}`,
  }))
}

async function equipmentRecords(): Promise<CommandRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("gym_equipments")
    .select(
      "id, name, equipment_code, room_id, status, facility:gym_facilities(id, name)"
    )
    .order("name")
    .limit(MAX_PER_GROUP)

  if (error) throw error

  return (
    data as unknown as Array<{
      id: string
      name: string
      equipment_code: string | null
      room_id: string | null
      status: string
      facility: Relation<{ id: string; name: string | null }>
    }>
  ).flatMap((equipment) => {
    const facilityId = one(equipment.facility)?.id

    if (!facilityId || !equipment.room_id) return []

    return [
      {
        id: `equipment-${equipment.id}`,
        group: "Equipment" as const,
        label: equipment.name,
        hint: joinHint(equipment.equipment_code, equipment.status),
        href: getEquipmentHref(facilityId, equipment.room_id, equipment.id),
      },
    ]
  })
}

async function feedbackRecords(role: string): Promise<CommandRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("facility_feedbacks")
    .select("id, subject, status")
    .order("created_at", { ascending: false })
    .limit(MAX_PER_GROUP)

  if (error) throw error

  return data.map((feedback) => ({
    id: `feedback-${feedback.id}`,
    group: "Feedback",
    label: feedback.subject,
    hint: feedback.status.replace(/_/g, " "),
    // Members see their feedback on the list page; there is no detail route.
    href: role === "member" ? "/feedback" : `/feedback/${feedback.id}`,
  }))
}

async function trainerRecords(): Promise<CommandRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("facility_pts")
    .select("pt_id, gym_facilities(name), users:pt_id(full_name)")
    .limit(MAX_PER_GROUP)

  if (error) throw error

  const seen = new Set<string>()

  return (
    data as unknown as Array<{
      pt_id: string
      gym_facilities: Relation<{ name: string | null }>
      users: Relation<{ full_name: string | null }>
    }>
  ).flatMap((row) => {
    const name = one(row.users)?.full_name

    if (!name || seen.has(row.pt_id)) return []
    seen.add(row.pt_id)

    return [
      {
        id: `trainer-${row.pt_id}`,
        group: "Trainers" as const,
        label: name,
        hint: one(row.gym_facilities)?.name ?? undefined,
        href: `/trainers/${row.pt_id}`,
      },
    ]
  })
}

/**
 * Everything the signed-in user can jump to from the search palette.
 * Each source is loaded with the user's own session, so row-level security
 * decides what shows up. A source that fails is skipped, not fatal.
 */
export async function getCommandIndex(): Promise<CommandRecord[]> {
  const user = await getAuthenticatedUser()

  const sources: Array<Promise<CommandRecord[]>> =
    user.role === "owner" || user.role === "manager"
      ? [
          memberRecords(),
          staffRecords(user.role),
          planRecords(),
          voucherRecords(),
          equipmentRecords(),
          feedbackRecords(user.role),
        ]
      : user.role === "pt"
        ? [memberRecords()]
        : [planRecords(), trainerRecords(), feedbackRecords(user.role)]

  const results = await Promise.allSettled(sources)

  return results.flatMap((result) => {
    if (result.status === "rejected") {
      console.error("Search index source failed", result.reason)
      return []
    }

    return result.value.slice(0, MAX_PER_GROUP)
  })
}
