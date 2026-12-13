"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { withRedirectToast } from "@/lib/redirect-toast"
import { createClient } from "@/lib/supabase/server"

type ActionState = {
  error?: string
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim()
}

function ratingValue(value: string) {
  if (!value) {
    return null
  }

  const parsed = Number(value)

  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : null
}

const makeupStart = z.object({
  sessionId: z.uuid(),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
})

export async function schedulePtMakeupSession(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const input = makeupStart.safeParse({
    sessionId: text(formData, "sessionId"),
    date: text(formData, "makeupDate"),
    time: text(formData, "makeupTime"),
  })

  if (!input.success) {
    return {
      error: "Choose a valid date and start time for the make-up session.",
    }
  }

  const { sessionId, date, time } = input.data
  const supabase = await createClient()
  const { data: result, error } = await supabase.rpc(
    "schedule_pt_makeup_session",
    {
      p_session_id: sessionId,
      p_starts_at: `${date}T${time}:00+07:00`,
    }
  )

  if (error) {
    console.error("Unable to schedule PT make-up session", error.code)
    return {
      error: "Unable to schedule the make-up session. Please try again.",
    }
  }

  switch (result) {
    case "after_course_end":
      return {
        error:
          "Choose a future time after the final session of the course ends.",
      }
    case "overlap":
      return {
        error: "The trainer or member already has a session during that time.",
      }
    case "scheduled": {
      revalidatePath("/overview")
      revalidatePath("/schedule")
      revalidatePath("/members/[memberId]/sessions", "page")
      const sessionHref = `/schedule/sessions/${sessionId}`
      revalidatePath(sessionHref)
      redirect(withRedirectToast(sessionHref, "Make-up session scheduled."))
    }
    default:
      return { error: "This session is no longer available to reschedule." }
  }
}

export async function sendPtSessionFeedback(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const sessionId = text(formData, "sessionId")
  const feedback = text(formData, "feedback")
  const nextSteps = text(formData, "nextSteps")
  const rating = ratingValue(text(formData, "rating"))

  if (!sessionId || !feedback) {
    return { error: "Enter session feedback before sending." }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user || user.app_metadata.app_role !== "pt") {
    return { error: "Only PT users can send session feedback." }
  }

  const sentAt = new Date().toISOString()
  const { error } = await supabase.from("pt_session_feedbacks").upsert(
    {
      session_id: sessionId,
      pt_id: user.id,
      feedback,
      rating,
      next_steps: nextSteps || null,
      status: "sent",
      sent_at: sentAt,
      member_read_at: null,
    },
    { onConflict: "session_id" }
  )

  if (error) {
    return { error: `Unable to send feedback: ${error.message}` }
  }

  revalidatePath("/schedule")
  revalidatePath(`/schedule/sessions/${sessionId}`)

  return {}
}
