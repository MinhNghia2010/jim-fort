import {
  redirectLegacyLink,
  type FacilitySearch,
} from "@/app/(main)/facility/legacy-links"
import { ManagerFacilityDetailPage } from "@/components/screens/manager/facility/ManagerFacilityDetailPage"
import { OwnerFacilityDetailPage } from "@/components/screens/owner/facility/OwnerFacilityDetailPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface FacilityPageProps {
  searchParams: FacilitySearch
  params: Promise<{
    facilityId: string
  }>
}

export default async function FacilityPage({
  params,
  searchParams,
}: FacilityPageProps) {
  const role = await getAuthenticatedRole()
  await redirectLegacyLink("facility", await params, searchParams)
  const { facilityId } = await params

  return renderRolePage(role, {
    owner: <OwnerFacilityDetailPage facilityId={facilityId} canAddRoom />,
    manager: <ManagerFacilityDetailPage facilityId={facilityId} />,
  })
}
