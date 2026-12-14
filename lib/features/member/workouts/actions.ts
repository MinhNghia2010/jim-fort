"use server"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { answersSchema, planSchema } from "./plan"
import { generateWorkout } from "./generate"

async function member() {
  const db = await createClient()
  const {
    data: { user },
  } = await db.auth.getUser()
  return user?.app_metadata.app_role === "member" ? { db, id: user.id } : null
}

export async function createWorkout(input: unknown) {
  const data = answersSchema.safeParse(input)
  if (!data.success)
    return { error: "Check your answers and choose one to five training days." }
  const context = await member()
  if (!context) return { error: "Sign in with a member account." }
  const { data: allowed, error } = await context.db.rpc(
    "claim_workout_generation"
  )
  if (error)
    return {
      error:
        "Workout planning is unavailable. Check your connection and try again.",
    }
  if (!allowed)
    return {
      error: "Check your account or wait one minute before generating again.",
    }
  return { plan: await generateWorkout(data.data) }
}
export async function saveWorkout(input: unknown) {
  const data = planSchema.safeParse(input)
  if (!data.success)
    return { error: "Check your exercise choices and try again." }
  const context = await member()
  if (!context) return { error: "Sign in with a member account." }
  const { error } = await context.db
    .from("member_workout_plans")
    .upsert({
      member_id: context.id,
      plan: data.data,
      updated_at: new Date().toISOString(),
    })
  if (error)
    return { error: "Could not save your workout. Your draft is still here." }
  revalidatePath("/workouts")
  revalidatePath("/schedule")
  return { saved: true }
}
