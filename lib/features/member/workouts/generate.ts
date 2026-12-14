import { z } from "zod"
import { structured } from "../../smart-pt-matching/provider"
import { choices, groups, type Answers, type Plan } from "./plan"

export async function generateWorkout(a: Answers): Promise<Plan> {
  const options = Object.fromEntries(groups.map((g) => [g, choices(a, g)]))
  const field = (group: string) =>
    z.enum(options[group] as [string, ...string[]])
  const schema = z.strictObject({
    legs: field("legs"),
    upper: field("upper"),
    core: field("core"),
    cardio: field("cardio"),
  })
  const picks = await structured(
    "workout",
    schema,
    "You are choosing exercises for an adult gym member. Select exactly one exercise per category from its allowed options. Personalize to experience, available equipment, session duration and goal. Favor simple supported movements for beginners, resistance exercises for experienced strength training, and low-impact cardio for stamina. Balance pushing and pulling with lower-body and stability work. Do not provide medical advice.",
    { ...a, options }
  )
  return {
    answers: a,
    picks: picks ?? {
      legs: "Chair squat",
      upper: "Wall push-up",
      core: "Bird dog",
      cardio: "Brisk walk",
    },
    source: picks ? "AI" : "Template",
    edited: false,
  }
}
