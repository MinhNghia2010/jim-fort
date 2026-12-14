import { z } from "zod"

export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]
export const goals = [
  "Build strength",
  "Improve stamina",
  "General fitness",
] as const
export const levels = ["Beginner", "Intermediate", "Experienced"] as const
export const gear = ["Bodyweight", "Dumbbells", "Full gym"] as const
export const lengths = [20, 30, 45] as const
export const answersSchema = z.strictObject({
  goal: z.enum(goals),
  level: z.enum(levels),
  equipment: z.enum(gear),
  minutes: z.union([z.literal(20), z.literal(30), z.literal(45)]),
  days: z
    .array(z.number().int().min(0).max(6))
    .min(1)
    .max(5)
    .refine((a) => a.every((day, i) => !i || day > a[i - 1])),
})
export type Answers = z.infer<typeof answersSchema>
const library = {
  legs: ["Chair squat", "Glute bridge", "Goblet squat", "Leg press"],
  upper: ["Wall push-up", "Prone W raise", "Dumbbell row", "Seated cable row"],
  core: ["Bird dog", "Dead bug", "Suitcase carry", "Cable Pallof press"],
  cardio: ["Brisk walk", "March in place", "Stationary bike", "Elliptical"],
} as const
export type Group = keyof typeof library
export const groups = Object.keys(library) as Group[]
export function choices(a: Answers, group: Group): string[] {
  const count =
    a.equipment === "Full gym"
      ? 4
      : a.equipment === "Dumbbells" && group !== "cardio"
        ? 3
        : 2
  return library[group].slice(0, count)
}
export const selectionSchema = z.strictObject({
  legs: z.string(),
  upper: z.string(),
  core: z.string(),
  cardio: z.string(),
})
export type Selection = z.infer<typeof selectionSchema>
export const planSchema = z
  .strictObject({
    answers: answersSchema,
    picks: selectionSchema,
    source: z.enum(["AI", "Template"]),
    edited: z.boolean(),
  })
  .refine((plan) =>
    groups.every((group) =>
      choices(plan.answers, group).includes(plan.picks[group])
    )
  )
export type Plan = z.infer<typeof planSchema>

// Return a cyclic weekly pattern, including the Sunday-to-Monday boundary.
export function schedule(plan: Plan) {
  const { answers: a, picks } = plan
  const strength: number[] = []
  const max = a.goal === "Improve stamina" ? 1 : a.level === "Beginner" ? 2 : 3
  // Among at most 5 days, find the largest well-spaced subset.
  let bestGap = 0
  for (let mask = 1; mask < 1 << a.days.length; mask++) {
    const selected = a.days.filter((_, i) => mask & (1 << i))
    if (selected.length > max || selected.length < strength.length) continue
    const gap = Math.min(
      ...selected.map((day, i) => (selected[i + 1] ?? selected[0] + 7) - day)
    )
    if (gap >= 2 && (selected.length > strength.length || gap > bestGap)) {
      strength.splice(0, strength.length, ...selected)
      bestGap = gap
    }
  }
  return a.days.map((day) => {
    const lifting = strength.includes(day)
    const reps =
      a.level === "Beginner" ? 6 : a.level === "Intermediate" ? 8 : 10
    const rounds =
      a.minutes === 20 || a.level === "Beginner" ? 1 : a.minutes === 30 ? 2 : 3
    const block = lifting ? Math.min(a.minutes - 10, rounds * 8) : 0
    const cardio = a.minutes - 10 - block
    const moves: { name: string; dose: string; group?: Group }[] = [
      { name: "Easy walk or march", dose: "5 min" },
    ]
    if (lifting)
      for (const group of ["legs", "upper", "core"] as const) {
        const name = picks[group]
        moves.push({
          group,
          name,
          dose:
            name === "Suitcase carry"
              ? rounds + " × 20 sec per side"
              : rounds +
                " × " +
                reps +
                " reps" +
                (/row|Bird dog|Dead bug|Pallof/.test(name) &&
                name !== "Seated cable row"
                  ? " per side"
                  : ""),
        })
      }
    if (cardio)
      moves.push({ name: picks.cardio, group: "cardio", dose: cardio + " min" })
    moves.push({ name: "Slow walk and cool down", dose: "5 min" })
    return {
      day,
      block,
      moves,
      title: lifting
        ? a.goal === "Build strength"
          ? "Full-body strength"
          : "Strength & cardio"
        : "Steady cardio",
    }
  })
}
