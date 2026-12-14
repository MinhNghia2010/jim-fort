import { test } from "node:test"
import assert from "node:assert/strict"
import {
  answersSchema,
  planSchema,
  schedule,
  gear,
  levels,
  lengths,
  goals,
  choices,
  groups,
  type Plan,
} from "../../lib/features/member/workouts/plan"
import { generateWorkout } from "../../lib/features/member/workouts/generate"
import { canAccessRoute } from "../../lib/routes"

const sample: Plan = {
  answers: {
    days: [0, 2, 6],
    goal: "Build strength",
    level: "Beginner",
    minutes: 30,
    equipment: "Bodyweight",
  },
  picks: {
    legs: "Chair squat",
    upper: "Wall push-up",
    core: "Bird dog",
    cardio: "Brisk walk",
  },
  source: "Template",
  edited: false,
}

test("member route and answer constraints", () => {
  for (const role of ["manager", "owner", "pt", "member"] as const)
    assert.equal(canAccessRoute("/workouts", role), role === "member")
  for (const days of [[], [0, 0], [0, 7], [5, 1], [1, 2, 3, 4, 5, 6]])
    assert.equal(
      answersSchema.safeParse({ ...sample.answers, days }).success,
      false
    )
  assert.equal(
    planSchema.safeParse({
      ...sample,
      picks: { ...sample.picks, legs: "Leg press" },
    }).success,
    false
  )
})

test("weekly cycle includes selected days, respects time budget and separates strength days", () => {
  for (let mask = 1; mask < 128; mask++) {
    const days = Array.from({ length: 7 }, (_, i) => i).filter(
      (i) => mask & (1 << i)
    )
    if (days.length > 5) continue
    for (const minutes of lengths)
      for (const goal of goals)
        for (const level of levels) {
          const result = schedule({
            ...sample,
            answers: { ...sample.answers, goal, days, minutes, level },
          })
          assert.deepEqual(
            result.map((r) => r.day),
            days
          )
          for (const day of result) {
            assert.equal(
              day.block +
                day.moves
                  .filter((x) => x.dose.endsWith(" min"))
                  .reduce((sum, x) => sum + parseInt(x.dose), 0),
              minutes
            )
            if (day.block)
              assert.ok(
                !result.some(
                  (other) => other.block && other.day === (day.day + 1) % 7
                )
              )
          }
        }
  }
})
test("provider failures use clearly labeled templates", async () => {
  const key = process.env.PT_AI_KEY
  try {
    delete process.env.PT_AI_KEY
    const plan = await generateWorkout(sample.answers)
    assert.deepEqual(plan, sample)
  } finally {
    if (key) process.env.PT_AI_KEY = key
  }
})
test(
  "real provider respects equipment",
  { skip: !process.env.PT_AI_KEY },
  async () => {
    for (const equipment of gear) {
      const plan = await generateWorkout({ ...sample.answers, equipment })
      assert.equal(plan.source, "AI")
      for (const g of groups)
        assert.ok(choices(plan.answers, g).includes(plan.picks[g]))
      console.log(equipment, plan.picks)
    }
  }
)
