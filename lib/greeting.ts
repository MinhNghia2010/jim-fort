import { scheduleTimeZone } from "@/lib/features/shared/schedule/utils"

const hourFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: scheduleTimeZone,
})

const todayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: scheduleTimeZone,
})

/** "Good morning, An" style heading for overview pages. */
export function getGreeting(name?: string | null, date = new Date()) {
  const hour = Number(hourFormatter.format(date))
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
  const trimmed = name?.trim()

  return trimmed ? `${greeting}, ${trimmed}` : greeting
}

export function formatToday(date = new Date()) {
  return todayFormatter.format(date)
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`
}
