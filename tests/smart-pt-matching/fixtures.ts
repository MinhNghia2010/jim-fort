import {
  emptyIntent,
  type Preferences,
  type Trainer,
  type Snapshot,
} from "../../lib/features/smart-pt-matching/engine"
export const slots = [1, 3].map((day) => ({
  day,
  start_time: "09:00",
  end_time: "10:00",
}))
export const p: Preferences = {
  frequency: 2,
  slots,
  level: "beginner",
  preferred: "b",
  gender: "no_preference",
}
export const i = {
  ...emptyIntent,
  primary: ["strength"],
  secondary: ["muscle_gain"],
}
export const t: Trainer = {
  name: "River",
  id: "b",
  facility: "gym",
  capacity: 8,
  hours: slots,
  levels: ["beginner"],
  specialties: ["strength", "muscle_gain"],
  gender: null,
}
export const s: Snapshot = {
  total: 6,
  facility: "gym",
  tomorrow: "2030-01-07",
  busy: [],
  trainers: [
    {
      ...t,
      id: "a",
      name: "Lake",
      specialties: ["endurance"],
      levels: ["advanced"],
    },
    t,
    { ...t, id: "c", name: "Robin", specialties: ["strength"] },
    { ...t, id: "d", name: "Ash", hours: slots.slice(1) },
  ],
}
export const conflict = {
  trainer: "b",
  own: false,
  b: "2030-01-14T02:30:00Z",
  e: "2030-01-14T03:30:00Z",
}
export const cases = [
  { s, p, i },
  {
    s,
    p: { ...p, preferred: "a", level: "advanced" },
    i: { ...i, primary: ["endurance"], secondary: [] },
  },
  { s: { ...s, busy: [conflict] }, p, i },
  { s: { ...s, busy: [{ ...conflict, own: true }] }, p, i },
]
