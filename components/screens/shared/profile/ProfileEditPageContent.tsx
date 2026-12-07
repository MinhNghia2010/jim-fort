import Link from "next/link"

import { getCurrentProfileData } from "@/app/(main)/profile/[username]/data"
import { updateCurrentProfile } from "@/app/(main)/profile/actions"
import { PageShell } from "@/components/PageShell"
import { MemberActionForm } from "@/components/screens/member/MemberActionForm"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

interface ProfileEditPageContentProps {
  roleLabel: string
}

export async function ProfileEditPageContent({
  roleLabel,
}: ProfileEditPageContentProps) {
  const profile = await getCurrentProfileData()
  const accountDetails = [
    { label: "Username", value: profile.username },
    { label: "Sign-in email", value: profile.email },
    { label: "Workspace role", value: roleLabel },
  ]

  return (
    <PageShell
      title="Edit profile"
      description="Update your name and contact number."
      backHref={`/profile/${profile.username}`}
      backLabel="Back to profile"
    >
      <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Contact details</h2>
          </CardHeader>
          <CardContent>
            <MemberActionForm
              action={updateCurrentProfile}
              submitLabel="Save changes"
              pendingLabel="Saving profile"
              successMessage="Profile updated"
              actionsClassName="flex-row flex-wrap gap-3 border-t pt-4"
              secondaryAction={
                <Button asChild variant="outline">
                  <Link href={`/profile/${profile.username}`}>Cancel</Link>
                </Button>
              }
            >
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel htmlFor="fullName">Full name</FieldLabel>
                  <Input
                    id="fullName"
                    name="fullName"
                    autoComplete="name"
                    defaultValue={profile.name}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="phone">Phone</FieldLabel>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    defaultValue={profile.phone ?? ""}
                  />
                </Field>
              </FieldGroup>
            </MemberActionForm>
          </CardContent>
        </Card>

        <Card className="gap-0">
          <CardHeader>
            <h2 className="text-lg font-semibold">Account details</h2>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              {accountDetails.map(({ label, value }) => (
                <div key={label} className="flex flex-col gap-1 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
