import { SmartPtMatching } from "./SmartPtMatching"
import { assignSubscriptionPt } from "@/app/(main)/manager-actions"
import { EditorPage } from "@/components/EditorPanel"
import { ManagerActionForm } from "@/components/screens/manager/ManagerActionForm"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group"
import {
  sortSubscriptionSlots,
  subscriptionWeekdays,
  subscriptionWeeklySlotIndexes,
} from "@/lib/features/shared/subscriptions/detail-utils"
import { createClient } from "@/lib/supabase/server"

import {
  ManagerRequestPreferences,
  type ManagerRequestPreference,
} from "./ManagerRequestPreferences"
import {
  ManagerScheduleDatePicker,
  ManagerTimeSelect,
  ManagerTrainerSelect,
} from "./ManagerRequestResponseControls"

type Props = {
  requestId: string
}

type RequestRow = {
  id: string
  status: string
  facility_id: string
  users: { full_name: string | null } | null
  membership_packages: { name: string | null } | null
}

type PtRow = {
  pt_id: string
  users: { full_name: string | null } | null
}

type AssignmentRow = {
  status: string
  users: { full_name: string | null } | null
}

export async function ManagerRequestResponsePage({ requestId }: Props) {
  const supabase = await createClient()
  const [requestResult, preferenceResult, assignmentResult] = await Promise.all(
    [
      supabase
        .from("membership_subscriptions")
        .select(
          "id,status,facility_id,users:member_id(full_name),membership_packages(name)"
        )
        .eq("id", requestId)
        .single(),
      supabase
        .from("membership_pt_preferences")
        .select(
          "sessions_per_week,preferred_pt:preferred_pt_id(full_name),preferred_pt_gender,experience_level,training_goal,notes,membership_pt_preference_time_slots(day_of_week,start_time,end_time)"
        )
        .eq("subscription_id", requestId)
        .maybeSingle(),
      supabase
        .from("membership_pt_assignments")
        .select("status,users:pt_id(full_name)")
        .eq("subscription_id", requestId)
        .order("created_at", { ascending: false }),
    ]
  )

  const request = requestResult.data as unknown as RequestRow | null
  const preference =
    preferenceResult.data as unknown as ManagerRequestPreference | null
  const assignments = (assignmentResult.data ??
    []) as unknown as AssignmentRow[]
  const pendingAssignment = assignments.find(
    (assignment) => assignment.status === "pending_member_decision"
  )
  const preferenceSlots = sortSubscriptionSlots(
    preference?.membership_pt_preference_time_slots
  )
  const { data: ptData, error: ptError } = request
    ? await supabase
        .from("facility_pts")
        .select("pt_id,users:pt_id(full_name)")
        .eq("facility_id", request.facility_id)
        .order("created_at", { ascending: true })
    : { data: [], error: null }
  const pts = (ptData ?? []) as unknown as PtRow[]
  const error =
    requestResult.error ??
    preferenceResult.error ??
    assignmentResult.error ??
    ptError

  const memberName = request?.users?.full_name ?? "Member"
  const planName = request?.membership_packages?.name ?? "Membership"

  return (
    <EditorPage
      title="Create PT setup response"
      description={
        request
          ? `${memberName} · ${planName}`
          : "Propose a trainer and schedule for member approval."
      }
      parents={[
        { label: "Requests", href: "/request" },
        { label: "PT setup request", href: `/request/${requestId}` },
      ]}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Response form could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {request ? (
        <div className="grid min-w-0 gap-4">
          <SmartPtMatching
            id={
              preference &&
              !pendingAssignment &&
              request.status === "pending_pt_setup"
                ? request.id
                : ""
            }
          >
            <Card className="min-w-0 xl:col-start-2 xl:row-start-1">
              <CardHeader className="border-b">
                <CardTitle role="heading" aria-level={2}>
                  Training preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="@container">
                <ManagerRequestPreferences
                  preference={preference}
                  slots={preferenceSlots}
                />
              </CardContent>
            </Card>

            <Card className="min-w-0 xl:col-start-1 xl:row-start-1">
              <CardHeader className="border-b">
                <CardTitle role="heading" aria-level={2}>
                  Proposed assignment
                </CardTitle>
                <CardDescription>
                  The member can accept or decline this proposal.
                </CardDescription>
              </CardHeader>
              <CardContent className="@container">
                {pendingAssignment ? (
                  <div className="grid gap-3">
                    <StatusBadge status="pending_member_decision" showDot>
                      Waiting for member decision
                    </StatusBadge>
                    <p className="text-sm wrap-anywhere text-muted-foreground">
                      The member is reviewing a proposal for{" "}
                      {pendingAssignment.users?.full_name ?? "the trainer"}.
                    </p>
                  </div>
                ) : !preference ? (
                  <div className="grid gap-3">
                    <StatusBadge status="pending" showDot>
                      Waiting for member preferences
                    </StatusBadge>
                    <p className="text-sm text-muted-foreground">
                      The member needs to share their training preferences
                      before you can propose a trainer and schedule.
                    </p>
                  </div>
                ) : request.status !== "pending_pt_setup" ? (
                  <div className="grid gap-3">
                    <StatusBadge status={request.status} showDot />
                    <p className="text-sm text-muted-foreground">
                      Trainer assignment has closed for this subscription.
                    </p>
                  </div>
                ) : (
                  <ManagerActionForm
                    action={assignSubscriptionPt}
                    submitLabel="Send response"
                    actionsClassName="items-start border-t pt-4"
                  >
                    <input
                      type="hidden"
                      name="subscriptionId"
                      value={request.id}
                    />

                    <FieldGroup>
                      <FieldGroup className="grid @md:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="ptId">Trainer</FieldLabel>
                          <ManagerTrainerSelect
                            name="ptId"
                            trainers={pts.map((pt) => ({
                              value: pt.pt_id,
                              label: pt.users?.full_name ?? "Trainer",
                            }))}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="startsOn">Start date</FieldLabel>
                          <ManagerScheduleDatePicker name="startsOn" />
                        </Field>
                      </FieldGroup>

                      <FieldSet className="gap-2 border-t pt-4">
                        <FieldLegend>Weekly schedule</FieldLegend>
                        <FieldDescription>
                          Member availability is prefilled where possible. Leave
                          unused days blank.
                        </FieldDescription>
                        <div className="divide-y">
                          {subscriptionWeeklySlotIndexes.map((index) => {
                            const slot = preferenceSlots.find(
                              (item) => item.day_of_week === index
                            )

                            return (
                              <div
                                key={index}
                                role="group"
                                aria-labelledby={`slot-day-${index}`}
                                className="grid gap-2 py-3 @lg:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)] @lg:items-center @lg:gap-3"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3
                                    id={`slot-day-${index}`}
                                    className="text-sm font-medium"
                                  >
                                    {subscriptionWeekdays[index]}
                                  </h3>
                                  {slot ? (
                                    <Badge variant="secondary">Preferred</Badge>
                                  ) : null}
                                </div>
                                <input
                                  type="hidden"
                                  name={`slotDay${index}`}
                                  value={index}
                                />
                                <div className="grid min-w-0 gap-2 @2xs:grid-cols-2">
                                  <ManagerTimeSelect
                                    name={`slotStart${index}`}
                                    defaultValue={slot?.start_time.slice(0, 5)}
                                    placeholder="Start"
                                  />
                                  <ManagerTimeSelect
                                    name={`slotEnd${index}`}
                                    defaultValue={slot?.end_time.slice(0, 5)}
                                    placeholder="End"
                                  />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </FieldSet>

                      <Field>
                        <FieldLabel htmlFor="note">
                          Message to member
                        </FieldLabel>
                        <InputGroup>
                          <InputGroupTextarea
                            id="note"
                            name="note"
                            placeholder="Add context about the trainer or schedule"
                          />
                        </InputGroup>
                      </Field>
                    </FieldGroup>
                  </ManagerActionForm>
                )}
              </CardContent>
            </Card>
          </SmartPtMatching>
        </div>
      ) : null}
    </EditorPage>
  )
}
