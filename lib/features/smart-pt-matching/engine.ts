export const specialties = [
  "strength",
  "muscle_gain",
  "weight_management",
  "endurance",
  "mobility",
  "general_fitness",
  "beginner_coaching",
] as const
export const levels = ["beginner", "intermediate", "advanced"] as const
export type Slot = { day: number; start_time: string; end_time: string }
export type Trainer = {
  id: string
  name: string
  facility: string
  hours: Slot[]
  capacity: number | null
  specialties: string[]
  levels: string[]
  gender: string | null
}
export type Snapshot = {
  total: number
  facility: string
  tomorrow: string
  trainers: Trainer[]
  busy: { trainer: string | null; own: boolean; b: string; e: string }[]
}
export type Preferences = {
  slots: Slot[]
  frequency: number
  preferred: string | null
  gender: string
  level: string
}
export type Intent = {
  primary: string[]
  secondary: string[]
  coaching: string[]
  flexibleDays: string[]
  flexibleTime: boolean
  required: string[]
}
export const emptyIntent: Intent = {
  primary: [],
  secondary: [],
  coaching: [],
  required: [],
  flexibleDays: [],
  flexibleTime: false,
}
const dayMs = 86400000
const week = (ms: number) =>
  Math.floor((ms + 7 * 3600000 + 3 * dayMs) / (7 * dayMs))
const date = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const at = (d: string, time: string) =>
  Date.parse(d + "T" + time.slice(0, 5) + ":00+07:00")
export const weights = {
  Goals: 35,
  Schedule: 35,
  Preferences: 15,
  Workload: 15,
}
export function goalScore(t: Trainer, i: Intent) {
  const goals = [...i.primary, ...i.primary, ...i.secondary]
  return goals.length && t.specialties.length
    ? goals.filter((g) => t.specialties.includes(g)).length / goals.length
    : null
}
export function preferenceScore(t: Trainer, p: Preferences, i: Intent) {
  const checks: boolean[] = []
  if (p.preferred) checks.push(t.id === p.preferred)
  if (p.gender !== "no_preference" && t.gender)
    checks.push(t.gender === p.gender)
  if (p.level !== "no_preference" && t.levels.length)
    checks.push(t.levels.includes(p.level))
  if (t.specialties.length)
    for (const g of i.coaching) checks.push(t.specialties.includes(g))
  return checks.length ? checks.filter(Boolean).length / checks.length : null
}
export function workloadScore(load: number, cap: number | null) {
  return cap ? Math.max(0, 1 - load / cap) : 1 / (1 + load)
}
export function scheduleScore(
  covered: number,
  target: number,
  options: number,
  possible: number
) {
  return Math.min(1, covered / target) * (0.8 + (0.2 * options) / possible)
}
export function weighted(
  scores: Record<keyof typeof weights, number | null>,
  config = weights
) {
  let sum = 0,
    den = 0
  for (const k of Object.keys(config) as (keyof typeof weights)[]) {
    const value = scores[k]
    if (value !== null) {
      sum += value * config[k]
      den += config[k]
    }
  }
  return den ? Math.round((100 * sum) / den) : 0
}

function subsets(slots: Slot[], size: number): Slot[][] {
  if (!size) return [[]]
  return slots.flatMap((s, j) =>
    subsets(slots.slice(j + 1), size - 1).map((tail) => [s, ...tail])
  )
}
export function schedule(t: Trainer, s: Snapshot, p: Preferences) {
  const target = Math.min(p.frequency, s.total)
  const allowed = p.slots.filter((x) =>
    t.hours.some(
      (h) =>
        h.day === x.day &&
        h.start_time <= x.start_time &&
        h.end_time >= x.end_time
    )
  )
  if (allowed.length < target) return "Outside working hours"
  const busy = s.busy
    .filter((x) => x.own || x.trainer === t.id)
    .map((x) => ({ ...x, start: Date.parse(x.b), end: Date.parse(x.e) }))
  // Prefix maximum end times also handle overlapping legacy reservations.
  busy.sort((a, b) => a.start - b.start)
  const latestEnd: number[] = []
  for (const x of busy)
    latestEnd.push(Math.max(latestEnd.at(-1) ?? -Infinity, x.end))
  function overlaps(start: number, end: number) {
    let low = 0,
      high = busy.length
    while (low < high) {
      const mid = Math.floor((low + high) / 2)
      if (busy[mid].start < end) low = mid + 1
      else high = mid
    }
    return low > 0 && latestEnd[low - 1] > start
  }
  const loads = new Map<number, number>()
  for (const x of busy)
    if (x.trainer === t.id)
      loads.set(week(x.start), (loads.get(week(x.start)) ?? 0) + 1)
  const plans = subsets(allowed, target).filter(
    (plan) => new Set(plan.map((x) => x.day)).size === target
  )
  let best: { start: string; slots: Slot[]; load: number } | undefined
  let options = 0,
    full = false
  // Shift the first eligible weekday by at most one week. Check every dated occurrence.
  for (let shift = 0; shift < 7; shift++) {
    const base = Date.parse(s.tomorrow) + shift * dayMs
    const dow = new Date(base).getUTCDay()
    for (const plan of plans) {
      const days = plan
        .map((x) => ({ ...x, offset: (x.day - dow + 7) % 7 }))
        .sort((a, b) => a.offset - b.offset)
      if (days[0].offset !== 0) continue
      const added = new Map<number, number>()
      let feasible = true,
        load = 0
      for (let j = 0; j < s.total; j++) {
        const slot = days[j % target]
        const d = date(
          base + (slot.offset + 7 * Math.floor(j / target)) * dayMs
        )
        const start = at(d, slot.start_time),
          end = at(d, slot.end_time),
          w = week(start)
        const current = loads.get(w) ?? 0
        load = Math.max(current, load)
        added.set(w, (added.get(w) ?? 0) + 1)
        if (t.capacity && current + added.get(w)! > t.capacity) {
          full = true
          feasible = false
          break
        }
        if (overlaps(start, end)) {
          feasible = false
          break
        }
      }
      if (feasible) {
        options++
        best ??= { start: date(base), slots: plan, load }
      }
    }
  }
  return best
    ? { ...best, options, possible: plans.length * target }
    : full
      ? "Weekly capacity reached"
      : "Member or trainer already booked"
}
export function rank(s: Snapshot, p: Preferences, i = emptyIntent) {
  const excluded: Record<string, number> = {}
  const unavailable: Trainer[] = []
  function skip(reason: string) {
    excluded[reason] = (excluded[reason] ?? 0) + 1
    return []
  }
  const target = Math.min(s.total, p.frequency)
  const byTrainer = new Map<string, Snapshot["busy"]>()
  const member = s.busy.filter((x) => x.own)
  for (const interval of s.busy) {
    if (!interval.trainer || interval.own) continue
    const group = byTrainer.get(interval.trainer) ?? []
    group.push(interval)
    byTrainer.set(interval.trainer, group)
  }
  const candidates = s.trainers
    .flatMap((t) => {
      if (t.facility !== s.facility) return []
      if (!t.hours.length) return skip("Working hours missing")
      if (i.required.some((g) => !t.specialties.includes(g)))
        return skip("Required specialty missing")
      const plan = schedule(
        t,
        { ...s, busy: [...member, ...(byTrainer.get(t.id) ?? [])] },
        p
      )
      if (typeof plan === "string") {
        unavailable.push(t)
        return skip(plan)
      }
      const scores = {
        Goals: goalScore(t, i),
        Schedule: scheduleScore(
          plan.slots.length,
          target,
          plan.options,
          plan.possible
        ),
        Preferences: preferenceScore(t, p, i),
        Workload: workloadScore(plan.load, t.capacity),
      }
      const matched = t.specialties.filter((g) =>
        [...i.primary, ...i.secondary, ...i.coaching, ...i.required].includes(g)
      )
      const facts = [
        `Covers all ${s.total} sessions at ${target} per week.`,
        `Peak existing load is ${plan.load} sessions in a matching week.`,
      ]
      if (matched.length)
        facts.push("Matches " + matched.join(", ").replaceAll("_", " ") + ".")
      if (t.id === p.preferred)
        facts.push("This is the member’s preferred trainer.")
      if (p.level !== "no_preference" && t.levels.includes(p.level))
        facts.push("Supports the requested experience level.")
      const limits = [
        !t.specialties.length && "Specialties unknown",
        scores.Goals !== null && scores.Goals < 1 && "Some goals unmatched",
        p.preferred &&
          p.preferred !== t.id &&
          "Different from preferred trainer",
        p.gender !== "no_preference" &&
          p.gender !== t.gender &&
          (t.gender ? "Gender preference unmatched" : "Gender unknown"),
        p.level !== "no_preference" &&
          !t.levels.includes(p.level) &&
          (t.levels.length ? "Level unmatched" : "Experience levels unknown"),
        !t.capacity && "No weekly limit configured",
        plan.options < plan.possible && "Limited start dates",
      ].filter(Boolean)
      return [
        {
          id: t.id,
          name: t.name,
          specialties: t.specialties,
          levels: t.levels,
          capacity: t.capacity,
          ...plan,
          scores,
          score: weighted(scores),
          facts,
          limits,
          explanation: facts.join(" "),
        },
      ]
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.start.localeCompare(b.start) ||
        a.load - b.load ||
        a.id.localeCompare(b.id)
    )
  function findPartial() {
    // Suggest a discussion only if the entire course fits a lower frequency.
    for (let frequency = target - 1; frequency > 0; frequency--) {
      for (const t of unavailable) {
        const alternative = schedule(
          t,
          { ...s, busy: [...member, ...(byTrainer.get(t.id) ?? [])] },
          { ...p, frequency }
        )
        if (typeof alternative !== "string")
          return { name: t.name, slots: alternative.slots }
      }
    }
    return null
  }
  return {
    candidates: candidates.slice(0, 3),
    excluded,
    partial: candidates.length ? null : findPartial(),
  }
}
export type Recommendation = ReturnType<typeof rank>["candidates"][number]
