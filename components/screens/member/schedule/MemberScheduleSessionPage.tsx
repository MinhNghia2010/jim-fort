import { notFound } from "next/navigation"
import { cancelPtSession } from "@/app/(main)/member-actions"
import { DeleteConfirmationButton } from "@/components/DeleteConfirmationButton"
import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import {
  MemberSessionFeedbackCard,
  type MemberSessionFeedback,
} from "@/components/screens/member/schedule/MemberSessionFeedbackCard"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { getScheduleSessionStatus } from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type SessionRow = {
  id: string
  subscription_id: string
  session_number: number
  starts_at: string
  ends_at: string
  status: string
  users: { full_name: string | null; phone: string | null } | null
  membership_subscriptions: {
    membership_packages: { name: string | null } | null
    gym_facilities: { name: string | null } | null
  } | null
}

interface MemberScheduleSessionPageProps {
  sessionId: string
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
  timeZone: "Asia/Ho_Chi_Minh",
})

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

export async function MemberScheduleSessionPage({
  sessionId,
}: MemberScheduleSessionPageProps) {
  const supabase = await createClient()
  const [sessionResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_pt_sessions")
      .select(
        "id,subscription_id,session_number,starts_at,ends_at,status,users:pt_id(full_name,phone),membership_subscriptions(membership_packages(name),gym_facilities(name))"
      )
      .eq("id", sessionId)
      .maybeSingle(),
    supabase
      .from("pt_session_feedbacks")
      .select(
        "id,feedback,rating,next_steps,status,sent_at,member_read_at,users:pt_id(full_name)"
      )
      .eq("session_id", sessionId)
      .maybeSingle(),
  ])

  if (!sessionResult.data && !sessionResult.error) {
    notFound()
  }

  const session = sessionResult.data as unknown as SessionRow | null
  const feedback = feedbackResult.data as MemberSessionFeedback | null
  const error = sessionResult.error ?? feedbackResult.error
  const startsAt = session ? new Date(session.starts_at) : null
  const endsAt = session ? new Date(session.ends_at) : null
  const now = new Date()
  const sessionStatus = session ? getScheduleSessionStatus(session, now) : null
  const canCancel =
    startsAt &&
    startsAt > now &&
    (sessionStatus === "scheduled" || sessionStatus === "rescheduled")

  return (
    <PageShell
      parents={[{ label: "Schedule", href: "/schedule" }]}
      title={session ? `Session ${session.session_number}` : "Session"}
      description={
        session?.membership_subscriptions?.membership_packages?.name ??
        "Personal training session"
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Session could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {session && startsAt && endsAt ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b">
              <h2 className="font-heading text-lg font-semibold">
                Session details
              </h2>
              <StatusBadge status={sessionStatus} showDot />
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-4">
                <div className="col-span-full">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Date and time
                  </dt>
                  <dd className="font-semibold">
                    <time dateTime={session.starts_at}>
                      {dateFormatter.format(startsAt)}
                    </time>
                  </dd>
                  <dd className="text-sm text-muted-foreground">
                    <time dateTime={session.starts_at}>
                      {timeFormatter.format(startsAt)}
                    </time>
                    {"–"}
                    <time dateTime={session.ends_at}>
                      {timeFormatter.format(endsAt)}
                    </time>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Trainer
                  </dt>
                  <dd className="font-medium wrap-break-word">
                    {session.users?.full_name ?? "Trainer"}
                  </dd>
                  {session.users?.phone ? (
                    <dd className="text-sm wrap-break-word text-muted-foreground">
                      {session.users.phone}
                    </dd>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Facility
                  </dt>
                  <dd className="font-medium wrap-break-word">
                    {session.membership_subscriptions?.gym_facilities?.name ??
                      "Facility"}
                  </dd>
                </div>
              </dl>
              {canCancel ? (
                <DeleteConfirmationButton
                  action={cancelPtSession}
                  className="mt-4"
                  confirmLabel="Cancel session"
                  description="Your trainer will be notified and will schedule this session again after your final session."
                  inputName="sessionId"
                  inputValue={session.id}
                  label="Cancel session"
                  successMessage="Session cancelled."
                  title="Cancel this training session?"
                />
              ) : null}
            </CardContent>
          </Card>

          <MemberSessionFeedbackCard
            feedback={feedback}
            sessionId={session.id}
          />
        </div>
      ) : null}
    </PageShell>
  )
}
