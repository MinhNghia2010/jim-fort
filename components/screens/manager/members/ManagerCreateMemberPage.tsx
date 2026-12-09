import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import { createManagedMember } from "@/app/(main)/manager-actions"
import type { ManagerCreateMemberPlanOption } from "@/app/(main)/members/data"
import { FormSelect } from "@/components/FormSelect"
import { PageShell } from "@/components/PageShell"
import { ManagerActionForm } from "@/components/screens/manager/ManagerActionForm"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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
import { Input } from "@/components/ui/input"

interface ManagerCreateMemberPageProps {
  planOptions: readonly ManagerCreateMemberPlanOption[]
}

export function ManagerCreateMemberPage({
  planOptions,
}: ManagerCreateMemberPageProps) {
  return (
    <PageShell
      backHref="/members"
      backLabel="Members"
      title="Create member"
      description="Set up a member login and select their first membership plan."
    >
      {planOptions.length ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.5fr)]">
          <Card className="min-w-0">
            <CardHeader className="border-b">
              <CardTitle role="heading" aria-level={2}>
                New member
              </CardTitle>
            </CardHeader>
            <CardContent className="@container">
              <ManagerActionForm
                action={createManagedMember}
                submitLabel="Create member"
                pendingLabel="Creating member"
                successMessage="Member created"
                actionsClassName="flex-row-reverse items-center justify-between gap-3 border-t pt-4"
                secondaryAction={
                  <Button asChild variant="outline">
                    <Link href="/members">Cancel</Link>
                  </Button>
                }
              >
                <FieldGroup>
                  <FieldSet>
                    <FieldLegend>Contact and sign-in</FieldLegend>
                    <FieldGroup className="grid @md:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="fullName">Full name</FieldLabel>
                        <Input id="fullName" name="fullName" required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="phone">Phone</FieldLabel>
                        <Input id="phone" name="phone" />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input id="email" name="email" type="email" required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="password">
                          Temporary password
                        </FieldLabel>
                        <Input
                          id="password"
                          name="password"
                          type="password"
                          minLength={8}
                          required
                        />
                        <FieldDescription>
                          Use at least 8 characters.
                        </FieldDescription>
                      </Field>
                    </FieldGroup>
                  </FieldSet>

                  <FieldSet className="border-t pt-4">
                    <FieldLegend>Membership</FieldLegend>
                    <Field>
                      <FieldLabel htmlFor="packageId">Initial plan</FieldLabel>
                      <FormSelect
                        id="packageId"
                        name="packageId"
                        options={planOptions.map((plan) => ({
                          value: plan.id,
                          label: plan.label,
                        }))}
                        defaultValue={planOptions[0]?.id}
                        placeholder="Select a plan"
                        required
                      />
                      <FieldDescription>
                        The member’s first subscription will start as pending.
                      </FieldDescription>
                    </Field>
                  </FieldSet>
                </FieldGroup>
              </ManagerActionForm>
            </CardContent>
          </Card>

          <div className="grid min-w-0 gap-4">
            <Card>
              <CardHeader>
                <CardTitle role="heading" aria-level={2}>
                  Member sign-in
                </CardTitle>
                <CardDescription>
                  The member can sign in with their email and temporary
                  password, then update their profile.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="gap-0 py-0">
              <CardHeader className="border-b py-4">
                <CardTitle role="heading" aria-level={2}>
                  Plan previews
                </CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <ul role="list" className="divide-y">
                  {planOptions.slice(0, 3).map((plan) => (
                    <li
                      key={plan.id}
                      className="px-4 py-3 wrap-anywhere sm:px-6"
                    >
                      <p className="font-medium">{plan.label}</p>
                      <p className="text-muted-foreground">
                        {plan.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Alert>
          <ShieldCheck />
          <AlertTitle>No active plans available</AlertTitle>
          <AlertDescription>
            An active membership plan is required to add a member.
          </AlertDescription>
        </Alert>
      )}
    </PageShell>
  )
}
