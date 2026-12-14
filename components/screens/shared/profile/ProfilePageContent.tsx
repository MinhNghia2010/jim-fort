import type { ReactNode } from "react"

import { getCurrentProfileData } from "@/app/(main)/profile/[username]/data"
import { PageShell } from "@/components/PageShell"
import { ProfileSettings } from "./ProfileSettings"

export async function ProfilePageContent({
  children,
  roleLabel,
}: {
  roleLabel: string
  children?: ReactNode
}) {
  const profile = await getCurrentProfileData()
  return (
    <PageShell title="Settings">
      <ProfileSettings profile={profile} roleLabel={roleLabel} key={profile.id}>
        {children}
      </ProfileSettings>
    </PageShell>
  )
}
