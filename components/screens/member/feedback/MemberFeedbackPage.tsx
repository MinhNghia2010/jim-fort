import { FormPanel } from "@/components/EditorPanel"
import { FeedbackInbox } from "@/components/screens/shared/messages/FeedbackInbox"
import { createFacilityFeedback } from "@/app/(main)/member-actions"
import { FormSelect } from "@/components/FormSelect"
import { PageShell } from "@/components/PageShell"
import { MemberActionForm } from "@/components/screens/member/MemberActionForm"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { createClient } from "@/lib/supabase/server"

type FacilityRow = {
  facility_id: string
  gym_facilities: { name: string | null; phone: string | null } | null
}

type FeedbackRow = {
  id: string
  facility_id: string
  responded_at: string | null
  subject: string
  message: string
  status: string
  rating: number | null
  created_at: string
  manager_response: string | null
}

export async function MemberFeedbackPage() {
  const supabase = await createClient()
  const [facilitiesResult, feedbackResult] = await Promise.all([
    supabase
      .from("membership_subscriptions")
      .select("facility_id,gym_facilities(name,phone)")
      .order("created_at", { ascending: false }),
    supabase
      .from("facility_feedbacks")
      .select(
        "id,facility_id,subject,message,status,rating,created_at,manager_response,responded_at"
      )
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
      actions={
        <FormPanel mode="add" title="Add feedback" trigger="Add feedback">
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
        </FormPanel>
      }
      description="Send a message to your gym and read replies from its manager."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Feedback could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      <FeedbackInbox
        viewer="member"
        items={feedbacks.map((i) => ({
          id: i.id,
          subject: i.subject,
          message: i.message,
          status: i.status,
          rating: i.rating,
          createdAt: i.created_at,
          managerResponse: i.manager_response,
          respondedAt: i.responded_at,
          facilityId: i.facility_id,
          facilityPhone: facilities.find((f) => f.facility_id === i.facility_id)
            ?.gym_facilities?.phone,
          facilityName:
            facilities.find((f) => f.facility_id === i.facility_id)
              ?.gym_facilities?.name ?? "Jim Fort",
        }))}
      />
    </PageShell>
  )
}
