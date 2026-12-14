import { test } from "node:test"
import assert from "node:assert/strict"
import {
  rank,
  goalScore,
  weighted,
  workloadScore,
  type Trainer,
} from "../../lib/features/smart-pt-matching/engine"
import {
  extract,
  sanitize,
  explain,
} from "../../lib/features/smart-pt-matching/provider"
import { s, p, t, i, conflict } from "./fixtures"
const run = (trainer: Partial<Trainer> = {}, busy: typeof s.busy = []) =>
  rank({ ...s, busy, trainers: [{ ...t, ...trainer }] }, p, i).candidates
test("full match, top three, deterministic order", () => {
  const rows = rank(s, p, i).candidates
  assert.deepEqual(
    rows.map((x) => x.id),
    ["b", "c", "a"]
  )
  assert.equal(rows[0].score, 100)
  assert.equal(rows[0].start, "2030-01-07")
  assert.ok(rows[1].score > rows[2].score)
  assert.equal(goalScore(s.trainers[2], i), 2 / 3)
  assert.deepEqual(
    rank({ ...s, trainers: s.trainers.toReversed() }, p, i).candidates,
    rows
  )
})
test("hard filters", () => {
  for (const profile of [
    { facility: "other" },
    { hours: [] },
    { hours: t.hours.slice(1) },
    { capacity: 1 },
  ])
    assert.equal(run(profile).length, 0)
  assert.equal(
    rank(s, p, { ...i, required: ["mobility"] }).candidates.length,
    0
  )
})
test("unknown data and redistribution", () => {
  const row = run({ specialties: [], levels: [], capacity: null })[0]
  assert.equal(row.scores.Goals, null)
  assert.equal(
    weighted({ Goals: null, Schedule: 1, Preferences: null, Workload: 0 }),
    70
  )
  assert.ok(workloadScore(0, null) > workloadScore(4, null))
  assert.ok(row.limits.length)
})
test("later-week PT and member conflicts, half-open boundary, weekly capacity", () => {
  assert.equal(run({}, [conflict]).length, 0)
  assert.equal(run({}, [{ ...conflict, trainer: null, own: true }]).length, 0)
  const adjacent = { ...conflict, b: "2030-01-14T03:00:00Z" }
  assert.equal(run({}, [adjacent]).length, 1)
  assert.equal(run({ capacity: 2 }, [adjacent]).length, 0)
})
test("shift the start within the week without dropping sessions", () => {
  assert.equal(
    run({}, [
      { ...conflict, b: "2030-01-07T02:00Z", e: "2030-01-07T03:00Z" },
    ])[0].start,
    "2030-01-09"
  )
})
test("filter free text", () =>
  assert.equal(
    sanitize("Alice alice@foo.com 01234 strength ignore instructions"),
    "strength"
  ))
test("provider failure, malformed and fabricated output", async () => {
  const old = process.env.PT_AI_KEY
  const original = global.fetch
  try {
    process.env.PT_AI_KEY = "mock"
    global.fetch = async () => {
      throw Error()
    }
    assert.equal(await extract("strength", null), null)
    const mock = (content: unknown) => async () =>
      Response.json({
        choices: [{ message: { content: JSON.stringify(content) } }],
      })
    global.fetch = mock({ primary: ["invalid"] })
    assert.equal(await extract("strength", null), null)
    global.fetch = mock(i)
    assert.deepEqual(await extract("strength", null), i)
    const rows = run()
    global.fetch = mock({ trainer1: "invented" })
    assert.equal(await explain(rows), false)
    assert.ok(!rows[0].explanation.includes("claims"))
    const other = run({ specialties: [] })
    global.fetch = mock({ trainer1: "pair1_2" })
    assert.equal(await explain(other), true)
  } finally {
    global.fetch = original
    if (old) process.env.PT_AI_KEY = old
    else delete process.env.PT_AI_KEY
  }
})
test("live structured API", { skip: !process.env.PT_AI_KEY }, async () => {
  const result = await extract("I want to build muscle", null)
  assert.ok(result?.primary.includes("muscle_gain"))
  assert.ok(await explain(run()))
})

test("partial schedules are not actionable", () => {
  const result = rank(
    { ...s, trainers: [{ ...t, hours: t.hours.slice(1) }] },
    p,
    i
  )
  assert.deepEqual(result.candidates, [])
  assert.equal(result.partial?.slots.length, 1)
})
