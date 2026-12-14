import { FormPanel } from "@/components/EditorPanel"
import { createClient } from "@/lib/supabase/server"
import {
  levels,
  specialties,
  type Slot,
} from "@/lib/features/smart-pt-matching/engine"
import { saveMatchingProfile } from "@/lib/features/smart-pt-matching/actions"
import { subscriptionWeekdays } from "@/lib/features/shared/subscriptions/detail-utils"
import { ManagerActionForm } from "../ManagerActionForm"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Field, FieldSet, FieldLabel, FieldLegend } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"

export async function MatchingProfiles({
  pt,
  facilities,
}: {
  pt: string
  facilities: { id: string; name: string }[]
}) {
  const db = await createClient()
  const { data, error } = await db
    .from("pt_matching_profiles")
    .select("facility_id,specialties,levels,hours,capacity,gender")
    .eq("pt_id", pt)
  if (error)
    return (
      <Alert>
        <AlertDescription>
          Trainer matching profiles unavailable.
        </AlertDescription>
      </Alert>
    )
  return facilities.map((f) => {
    const profile = data.find((p) => p.facility_id === f.id)
    return (
      <Card key={f.id} className="@container">
        <CardHeader>
          <CardTitle>Trainer matching · {f.name}</CardTitle>
          <CardDescription>
            Enter confirmed details. Leave non-working days blank. Without
            working hours this trainer is available for manual proposals only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormPanel
            mode={profile ? "edit" : "add"}
            title={`Trainer matching · ${f.name}`}
            trigger={profile ? "Edit matching profile" : "Add matching profile"}
          >
            <ManagerActionForm
              action={saveMatchingProfile}
              submitLabel="Save matching profile"
              successMessage="Trainer profile updated"
            >
              <input type="hidden" name="pt" value={pt} />
              <input type="hidden" name="facility" value={f.id} />
              {(["specialties", "levels"] as const).map((key) => (
                <FieldSet key={key}>
                  <FieldLegend>
                    {key === "levels" ? "Experience levels" : "Specialties"}
                  </FieldLegend>
                  <div className="flex flex-wrap gap-4">
                    {(key === "levels" ? levels : specialties).map((tag) => (
                      <FieldLabel key={tag}>
                        <Checkbox
                          name={key}
                          value={tag}
                          defaultChecked={profile?.[key].includes(tag) ?? false}
                        />
                        {tag.replaceAll("_", " ")}
                      </FieldLabel>
                    ))}
                  </div>
                </FieldSet>
              ))}
              <div className="grid gap-3 @md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={"cap" + f.id}>
                    Weekly session limit
                  </FieldLabel>
                  <Input
                    id={"cap" + f.id}
                    type="number"
                    min={1}
                    max={168}
                    name="capacity"
                    placeholder="No limit"
                    defaultValue={profile?.capacity ?? ""}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={"gender" + f.id}>
                    Trainer gender (optional)
                  </FieldLabel>
                  <select
                    className="h-10 rounded-full border bg-card px-4 text-sm"
                    name="gender"
                    id={"gender" + f.id}
                    defaultValue={profile?.gender ?? ""}
                  >
                    <option value="">Unspecified</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </Field>
              </div>
              <FieldSet>
                <FieldLegend>Working hours · Vietnam time</FieldLegend>
                {subscriptionWeekdays.map((label, day) => {
                  const slot = profile?.hours.find((x: Slot) => x.day === day)
                  return (
                    <div
                      key={day}
                      className="grid grid-cols-2 items-center gap-2 @lg:grid-cols-3"
                    >
                      <span className="col-span-2 text-sm @lg:col-span-1">
                        {label}
                      </span>
                      <Input
                        type="time"
                        aria-label={label + " start"}
                        name={"from" + day}
                        defaultValue={slot?.start_time}
                      />
                      <Input
                        type="time"
                        aria-label={label + " end"}
                        name={"to" + day}
                        defaultValue={slot?.end_time}
                      />
                    </div>
                  )
                })}
              </FieldSet>
            </ManagerActionForm>
          </FormPanel>
        </CardContent>
      </Card>
    )
  })
}
