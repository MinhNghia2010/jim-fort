import { createClient } from "@/lib/supabase/server"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { planSchema } from "./plan"

export async function getWorkout() {
  const user = await getAuthenticatedUser()
  const db = await createClient()
  const { data, error } = await db
    .from("member_workout_plans")
    .select("plan")
    .eq("member_id", user.id)
    .maybeSingle()
  return { plan: planSchema.safeParse(data?.plan).data ?? null, error }
}
