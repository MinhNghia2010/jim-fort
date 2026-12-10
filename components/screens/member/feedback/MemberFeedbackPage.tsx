import { MessageCircle } from "lucide-react"

import { createFacilityFeedback } from "@/app/(main)/member-actions"
import { FormSelect } from "@/components/FormSelect"
import { PageShell } from "@/components/PageShell"
import { MemberActionForm } from "@/components/screens/member/MemberActionForm"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createClient } from "@/lib/supabase/server"

type FacilityRow = {
  facility_id: string
  gym_facilities: { name: string | null } | null
}

type FeedbackRow = {
  id: string
  subject: string
  message: string
  status: string
  rating: number | null
  created_at: string
  manager_response: string | null
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
})

export async function MemberFeedbackPage() {
  const supabase = await createClient()
  const [facilitiesResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_subscriptions")
      .select("facility_id,gym_facilities(name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("facility_feedbacks")
      .select("id,subject,message,status,rating,created_at,manager_response")
      .order("created_at", { ascending: false }),
  ])

  const facilities = Array.from(
    new Map(
      ((facilitiesResult.data ?? []) as unknown as FacilityRow[]).map((row) => [
        row.facility_id,
        row,
      ])
    ).values()
  )
  const feedbacks = (feedbackResult.data ?? []) as unknown as FeedbackRow[]
  const error = facilitiesResult.error ?? feedbackResult.error

  return (
    <PageShell
      title="Facility feedback"
      description="Send a message to your gym and read replies from its manager."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Feedback could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Card>
          <CardHeader>
            <h2 className="font-heading text-lg font-semibold">New feedback</h2>
            <CardDescription>
              Choose a facility where you’ve had a membership.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MemberActionForm
              action={createFacilityFeedback}
              submitLabel="Send feedback"
              buttonClassName="sm:w-fit"
            >
              <FieldGroup className="gap-3">
                <Field>
                  <FieldLabel htmlFor="facilityId">Facility</FieldLabel>
                  <FormSelect
                    id="facilityId"
                    name="facilityId"
                    options={facilities.map((facility) => ({
                      value: facility.facility_id,
                      label: facility.gym_facilities?.name ?? "Jim Fort",
                    }))}
                    defaultValue={facilities[0]?.facility_id}
                    placeholder="Select a facility"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="subject">Subject</FieldLabel>
                  <Input id="subject" name="subject" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="message">Message</FieldLabel>
                  <Textarea id="message" name="message" rows={4} required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="rating">
                    Rating from 1 to 5 (optional)
                  </FieldLabel>
                  <Input
                    id="rating"
                    name="rating"
                    type="number"
                    min="1"
                    max="5"
                    className="w-24"
                  />
                </Field>
              </FieldGroup>
            </MemberActionForm>
          </CardContent>
        </Card>

        <section aria-labelledby="member-feedback-history">
          <Card className="gap-0 py-0">
            <CardHeader className="py-4">
              <h2
                id="member-feedback-history"
                className="font-heading text-lg font-semibold"
              >
                Sent feedback
              </h2>
            </CardHeader>
            <CardContent className="px-0">
              {feedbacks.length ? (
                <ul className="divide-y divide-border border-t">
                  {feedbacks.map((feedback) => (
                    <li key={feedback.id} className="grid gap-3 px-4 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold wrap-break-word">
                            {feedback.subject}
                          </h3>
                          <time
                            dateTime={feedback.created_at}
                            className="text-xs text-muted-foreground"
                          >
                            {date.format(new Date(feedback.created_at))}
                          </time>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {feedback.rating ? (
                            <Badge variant="secondary">
                              Rating {feedback.rating}/5
                            </Badge>
                          ) : null}
                          <StatusBadge status={feedback.status} showDot />
                        </div>
                      </div>
                      <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap">
                        {feedback.message}
                      </p>
                      {feedback.manager_response ? (
                        <div className="grid gap-1 rounded-2xl bg-muted/60 px-3 py-2">
                          <h4 className="text-xs font-semibold">
                            Manager response
                          </h4>
                          <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap">
                            {feedback.manager_response}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No manager response yet.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty className="border-t">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageCircle />
                    </EmptyMedia>
                    <EmptyTitle>No feedback yet</EmptyTitle>
                    <EmptyDescription>
                      Your sent messages and manager replies will appear here.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </PageShell>
  )
}
