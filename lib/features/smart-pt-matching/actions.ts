"use server"
import { z } from "zod"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { levels, specialties, rank, type Snapshot, type Slot } from "./engine"
import { extract, explain } from "./provider"

export async function generateMatches(id: string) {
  const error =
    "Matching unavailable. Check the request, facility access and database setup."
  if (!z.uuid().safeParse(id).success) return { error }
  const db = await createClient()
  const {
    data: { user },
  } = await db.auth.getUser()
  if (user?.app_metadata.app_role !== "manager") return { error }
  const actor = user.id,
    lease = crypto.randomUUID()
  const admin = createAdminClient()
  const { data, error: failure } = await admin.rpc("pt_match_snapshot", {
    actor,
    request_id: id,
    lease,
  })
  if (failure)
    return {
      error:
        failure.message === "Matching limit"
          ? "Matching already running or rate limit reached. Retry in a minute."
          : error,
    }
  try {
    const s = data as Snapshot
    const { data: p } = await db
      .from("membership_pt_preferences")
      .select(
        "preferred_pt_id,preferred_pt_gender,experience_level,sessions_per_week,training_goal,notes,membership_pt_preference_time_slots(day_of_week,start_time,end_time)"
      )
      .eq("subscription_id", id)
      .single()
    if (!p || !s.total || s.total > 1000) return { error }
    const slots: Slot[] = p.membership_pt_preference_time_slots
      .map(
        (x: { day_of_week: number; start_time: string; end_time: string }) => ({
          day: x.day_of_week,
          start_time: x.start_time.slice(0, 5),
          end_time: x.end_time.slice(0, 5),
        })
      )
      .sort((a: Slot, b: Slot) => a.day - b.day)
    if (!slots.length || slots.length > 7)
      return { error: "Check the member’s weekly availability." }
    const intent = await extract(p.training_goal, p.notes)
    if (
      intent &&
      p.experience_level !== "no_preference" &&
      p.experience_level !== "beginner"
    ) {
      intent.coaching = intent.coaching.filter((g) => g !== "beginner_coaching")
      intent.required = intent.required.filter((g) => g !== "beginner_coaching")
    }
    const result = rank(
      s,
      {
        slots,
        frequency: p.sessions_per_week,
        level: p.experience_level,
        gender: p.preferred_pt_gender,
        preferred: p.preferred_pt_id,
      },
      intent ?? undefined
    )
    const explained = await explain(result.candidates)
    return {
      result: {
        ...result,
        intent,
        explained,
        total: s.total,
        frequency: p.sessions_per_week,
      },
    }
  } finally {
    await admin.rpc("pt_release", { actor, lease })
  }
}

export async function saveMatchingProfile(
  _state: { error?: string },
  form: FormData
) {
  const parsed = z
    .object({
      pt_id: z.uuid(),
      facility_id: z.uuid(),
      specialties: z.array(z.enum(specialties)).max(7),
      levels: z.array(z.enum(levels)).max(3),
      gender: z.enum(["male", "female"]).nullable(),
      capacity: z.coerce.number().int().min(1).max(168).nullable(),
      hours: z.array(
        z
          .object({
            day: z.number(),
            start_time: z.iso.time({ precision: -1 }),
            end_time: z.iso.time({ precision: -1 }),
          })
          .refine((x) => x.start_time < x.end_time)
      ),
    })
    .safeParse({
      pt_id: form.get("pt"),
      facility_id: form.get("facility"),
      specialties: form.getAll("specialties"),
      levels: form.getAll("levels"),
      gender: form.get("gender") || null,
      capacity: form.get("capacity") || null,
      hours: Array.from({ length: 7 }, (_, day) => ({
        day,
        start_time: form.get("from" + day),
        end_time: form.get("to" + day),
      })).filter((x) => x.start_time || x.end_time),
    })
  if (!parsed.success)
    return {
      error: "Check profile fields and enter both times for each working day.",
    }
  const db = await createClient()
  const { error } = await db.from("pt_matching_profiles").upsert(parsed.data)
  if (error)
    return { error: "Could not save this profile. Check facility access." }
  revalidatePath("/staffs/" + parsed.data.pt_id)
  return {}
}
