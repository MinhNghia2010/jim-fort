import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { generateWorkout } from "../../lib/features/member/workouts/generate"
import { explain, extract } from "../../lib/features/smart-pt-matching/provider"
import { rank } from "../../lib/features/smart-pt-matching/engine"
import { i, p, s } from "./fixtures"

const answers = {
  days: [0, 3],
  goal: "Build strength",
  level: "Beginner",
  minutes: 30,
  equipment: "Bodyweight",
} as const

function observe(t: TestContext, key: string, url: string) {
  const events: unknown[][] = []
  const record = (...args: unknown[]) => {
    events.push(args)
  }
  t.mock.method(console, "info", record)
  t.mock.method(console, "warn", record)
  const old = process.env
  t.after(() => {
    process.env = old
  })
  process.env = { ...old, PT_AI_KEY: key, PT_AI_URL: url }
  return events
}

function completion(
  data: unknown,
  finish = "stop",
  refusal: string | null = null
) {
  return Response.json({
    choices: [
      {
        message: { content: JSON.stringify(data), refusal },
        finish_reason: finish,
      },
    ],
  })
}

test("a rejected completion falls back, retry validates, and cache hits do not count as provider calls", async (t) => {
  const workout = () => generateWorkout({ ...answers, days: [...answers.days] })
  const picks = {
    legs: "Glute bridge",
    upper: "Wall push-up",
    core: "Bird dog",
    cardio: "Brisk walk",
  }
  const responses = [
    completion(picks, "length"),
    completion(picks, "stop", "private refusal"),
    completion({ ...picks, legs: "Leg press" }),
    completion(picks),
  ]
  const request = t.mock.method(globalThis, "fetch", async () =>
    responses.shift()
  )
  const events = observe(t, "test-only", "https://example.invalid/private")

  for (let n = 0; n < 3; n++) assert.equal((await workout()).source, "Template")
  assert.equal((await workout()).source, "AI")
  assert.deepEqual((await workout()).picks, picks)
  assert.equal(request.mock.callCount(), 4)
  assert.deepEqual(events, [
    ["[PT AI] fallback", "invalid_output", "workout"],
    ["[PT AI]", "validated", "workout", "custom"],
    ["[PT AI]", "cache_hit", "workout", "custom"],
  ])
})

test("PT intent and explanation report separate outcomes without logging member or provider data", async (t) => {
  const events = observe(
    t,
    "jimfort-local-test",
    "http://127.0.0.1:18451/v1/chat/completions"
  )
  const responses = [
    completion(i),
    new Response("private detail", { status: 429 }),
  ]
  t.mock.method(globalThis, "fetch", async () => responses.shift())
  assert.deepEqual(await extract("build muscle", "strength"), i)
  const rows = rank(s, p, i).candidates
  assert.equal(await explain(rows), false)
  assert.deepEqual(events, [
    ["[PT AI]", "validated", "pt_intent", "loopback"],
    ["[PT AI] fallback", "http_429", "pt_explanation"],
  ])
})
