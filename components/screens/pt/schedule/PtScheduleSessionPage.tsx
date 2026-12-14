import { FormPanel } from "@/components/EditorPanel"
import {
  schedulePtMakeupSession,
  sendPtSessionFeedback,
} from "@/app/(main)/pt-actions"
import { DatePickerField } from "@/components/DatePickerField"
import { PageShell } from "@/components/PageShell"
import { PtActionForm } from "@/components/screens/pt/PtActionForm"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  getScheduleSessionStatus,
  scheduleDayKey,
  scheduleTimeZone,
} from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type Props = {
  sessionId: string
}

type SessionRow = {
  id: string
  subscription_id: string
  session_number: number
  starts_at: string
  ends_at: string
  status: string
  users: { full_name: string | null } | null
}

type FeedbackRow = {
  feedback: string
  rating: number | null
  next_steps: string | null
  status: string
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: scheduleTimeZone,
})

function MakeupSessionCard({
  sessionId,
  courseEnd,
  now,
}: {
  sessionId: string
  courseEnd: string
  now: Date
}) {
  const finalSessionEnd = new Date(courseEnd)
  const earliestDate = scheduleDayKey(
    new Date(Math.max(finalSessionEnd.getTime(), now.getTime()))
  )

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>
          <h2>Schedule a make-up session</h2>
        </CardTitle>
        <CardDescription>
          Choose a time after the final session ends on{" "}
          <time dateTime={courseEnd}>{date.format(finalSessionEnd)}</time> (gym
          time). The original duration will be kept.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormPanel
          mode="add"
          title="Schedule a make-up session"
          trigger="Add make-up session"
        >
          <PtActionForm
            action={schedulePtMakeupSession}
            submitLabel="Schedule make-up"
            pendingLabel="Scheduling"
          >
            <input type="hidden" name="sessionId" value={sessionId} />
            <FieldGroup className="grid sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="makeup-date">Date</FieldLabel>
                <DatePickerField
                  id="makeup-date"
                  name="makeupDate"
                  defaultValue={earliestDate}
                  min={earliestDate}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="makeup-time">Start time</FieldLabel>
                <Input
                  id="makeup-time"
                  name="makeupTime"
                  type="time"
                  required
                />
              </Field>
            </FieldGroup>
          </PtActionForm>
        </FormPanel>
      </CardContent>
    </Card>
  )
}

export async function PtScheduleSessionPage({ sessionId }: Props) {
  const supabase = await createClient()
  const [sessionResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_pt_sessions")
      .select(
        "id,subscription_id,session_number,starts_at,ends_at,status,users:member_id(full_name)"
      )
      .eq("id", sessionId)
      .single(),
    supabase
      .from("pt_session_feedbacks")
      .select("feedback,rating,next_steps,status")
      .eq("session_id", sessionId)
      .maybeSingle(),
  ])

  const session = sessionResult.data as unknown as SessionRow | null
  const feedback = feedbackResult.data as unknown as FeedbackRow | null
  const error = sessionResult.error ?? feedbackResult.error

  let courseEnd: string | undefined
  let makeupError = false

  if (session?.status === "cancelled") {
    const request = await supabase
      .from("membership_pt_sessions")
      .select("makeup_requested")
      .eq("id", session.id)
      .single()

    makeupError = Boolean(request.error)

    if (request.data?.makeup_requested) {
      const finalSession = await supabase
        .from("membership_pt_sessions")
        .select("ends_at")
        .eq("subscription_id", session.subscription_id)
        .order("ends_at", { ascending: false })
        .limit(1)
        .single()

      courseEnd = finalSession.data?.ends_at
      makeupError = Boolean(finalSession.error)
    }
  }

  return (
    <PageShell
      title={session ? `Session ${session.session_number}` : "Session details"}
      description="Review the appointment and share feedback with the member."
      parents={[{ label: "Schedule", href: "/schedule" }]}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Session could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}
      {makeupError ? (
        <Alert variant="destructive">
          <AlertTitle>Make-up scheduling is unavailable</AlertTitle>
          <AlertDescription>
            Contact your workspace administrator.
          </AlertDescription>
        </Alert>
      ) : null}

      {session ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>
                <h2 className="wrap-break-word">
                  {session.users?.full_name ?? "Member"}
                </h2>
              </CardTitle>
              <CardDescription>Training appointment</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="grid content-start gap-1.5">
                  <dt className="text-muted-foreground">Starts</dt>
                  <dd className="font-medium">
                    <time dateTime={session.starts_at}>
                      {date.format(new Date(session.starts_at))}
                    </time>
                  </dd>
                </div>
                <div className="grid content-start gap-1.5">
                  <dt className="text-muted-foreground">Ends</dt>
                  <dd className="font-medium">
                    <time dateTime={session.ends_at}>
                      {date.format(new Date(session.ends_at))}
                    </time>
                  </dd>
                </div>
                <div className="grid content-start gap-1.5">
                  <dt className="text-muted-foreground">Session status</dt>
                  <dd>
                    <StatusBadge
                      status={getScheduleSessionStatus(session)}
                      showDot
                    />
                  </dd>
                </div>
                <div className="grid content-start gap-1.5">
                  <dt className="text-muted-foreground">Feedback</dt>
                  <dd>
                    <StatusBadge
                      status={feedback?.status ?? "not sent"}
                      showDot
                    />
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {courseEnd ? (
            <MakeupSessionCard
              sessionId={session.id}
              courseEnd={courseEnd}
              now={new Date()}
            />
          ) : (
            <Card>
              <CardHeader className="border-b">
                <CardTitle>
                  <h2>Session feedback</h2>
                </CardTitle>
                <CardDescription>
                  The member can see your feedback and next steps.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FormPanel
                  mode={feedback ? "edit" : "add"}
                  title={
                    feedback ? "Edit session feedback" : "Add session feedback"
                  }
                  trigger={feedback ? "Edit feedback" : "Add feedback"}
                >
                  <PtActionForm
                    action={sendPtSessionFeedback}
                    submitLabel={feedback ? "Update feedback" : "Send feedback"}
                    pendingLabel="Saving feedback"
                    successMessage="Feedback saved"
                  >
                    <input type="hidden" name="sessionId" value={session.id} />
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="rating">
                          Rating (optional)
                        </FieldLabel>
                        <Input
                          id="rating"
                          name="rating"
                          type="number"
                          min="1"
                          max="5"
                          aria-describedby="rating-description"
                          className="max-w-24"
                          defaultValue={feedback?.rating ?? ""}
                        />
                        <FieldDescription id="rating-description">
                          Rate the session from 1 to 5.
                        </FieldDescription>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="feedback">Feedback</FieldLabel>
                        <Textarea
                          id="feedback"
                          name="feedback"
                          defaultValue={feedback?.feedback ?? ""}
                          rows={4}
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="nextSteps">
                          Next steps (optional)
                        </FieldLabel>
                        <Textarea
                          id="nextSteps"
                          name="nextSteps"
                          defaultValue={feedback?.next_steps ?? ""}
                          rows={3}
                        />
                      </Field>
                    </FieldGroup>
                  </PtActionForm>
                </FormPanel>
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}
    </PageShell>
  )
}
