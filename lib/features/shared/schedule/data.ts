import { createClient } from "@/lib/supabase/server"
import {
  scheduleMonthParam,
  type ScheduleFeedbackRow,
  type ScheduleSessionRow,
} from "./utils"

type SessionWithFeedback = ScheduleSessionRow & {
  feedback: ScheduleFeedbackRow | ScheduleFeedbackRow[] | null
}

export async function getScheduleData(
  participant: "pt_id" | "member_id",
  selectedMonth: Date,
  nextMonth: Date
) {
  const db = await createClient()
  // Calendar months start at midnight in Asia/Bangkok, independent of server time.
  const { data, error } = await db
    .from("membership_pt_sessions")
    .select(
      `id,session_number,starts_at,ends_at,status,users:${participant}(full_name),feedback:pt_session_feedbacks(session_id,status)`
    )
    .gte("starts_at", `${scheduleMonthParam(selectedMonth)}-01T00:00:00+07:00`)
    .lt("starts_at", `${scheduleMonthParam(nextMonth)}-01T00:00:00+07:00`)
    .order("starts_at", { ascending: true })

  const monthSessions = (data ?? []) as unknown as SessionWithFeedback[]
  const feedbacks = monthSessions.flatMap(({ feedback }) => feedback ?? [])

  // Keep navigation available for an empty month if other months have sessions.
  if (!error && !monthSessions.length) {
    const history = await db
      .from("membership_pt_sessions")
      .select("id")
      .limit(1)
    return {
      error: history.error,
      monthSessions,
      feedbacks,
      hasSessions: Boolean(history.data?.length),
    }
  }
  return {
    error,
    monthSessions,
    feedbacks,
    hasSessions: monthSessions.length > 0,
  }
}
