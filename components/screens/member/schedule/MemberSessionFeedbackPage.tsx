import { notFound } from "next/navigation"
import { PageShell } from "@/components/PageShell"
import {
  MemberSessionFeedbackCard,
  type MemberSessionFeedback,
} from "@/components/screens/member/schedule/MemberSessionFeedbackCard"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase/server"

type FeedbackRow = MemberSessionFeedback & {
  membership_pt_sessions: {
    session_number: number
    starts_at: string
  } | null
}

interface MemberSessionFeedbackPageProps {
  sessionId: string
}

export async function MemberSessionFeedbackPage({
  sessionId,
}: MemberSessionFeedbackPageProps) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_session_feedbacks")
    .select(
      "id,feedback,rating,next_steps,status,sent_at,member_read_at,users:pt_id(full_name),membership_pt_sessions(session_number,starts_at)"
    )
    .eq("session_id", sessionId)
    .maybeSingle()

  if (!data && !error) {
    notFound()
  }

  const feedback = data as unknown as FeedbackRow | null

  return (
    <PageShell
      parents={[
        { label: "Schedule", href: "/schedule" },
        { label: "Session", href: `/schedule/sessions/${sessionId}` },
      ]}
      title={
        feedback?.membership_pt_sessions
          ? `Session ${feedback.membership_pt_sessions.session_number}`
          : "PT feedback"
      }
      description="Feedback and next steps from your trainer."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Feedback could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {feedback ? (
        <div className="max-w-3xl">
          <MemberSessionFeedbackCard
            feedback={feedback}
            sessionId={sessionId}
          />
        </div>
      ) : null}
    </PageShell>
  )
}
