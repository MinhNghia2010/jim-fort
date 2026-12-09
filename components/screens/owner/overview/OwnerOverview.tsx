import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { getOwnerOverviewPageProps } from "@/lib/features/owner/overview/data"

import { OwnerOverviewPage } from "./OwnerOverviewPage"

export async function OwnerOverview() {
  const [overviewProps, user] = await Promise.all([
    getOwnerOverviewPageProps(),
    getAuthenticatedUser(),
  ])

  return <OwnerOverviewPage {...overviewProps} userName={user.fullName} />
}
