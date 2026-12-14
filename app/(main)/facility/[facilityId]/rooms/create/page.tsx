import {
  redirectLegacyLink,
  type FacilitySearch,
} from "@/app/(main)/facility/legacy-links"
import { OwnerCreateRoomPage } from "@/components/screens/owner/facility/OwnerCreateRoomPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface CreateFacilityRoomPageProps {
  searchParams: FacilitySearch
  params: Promise<{
    facilityId: string
  }>
}

export default async function CreateFacilityRoomPage({
  params,
  searchParams,
}: CreateFacilityRoomPageProps) {
  const role = await getAuthenticatedRole()
  await redirectLegacyLink("createRoom", await params, searchParams)
  const { facilityId } = await params

  return renderRolePage(role, {
    owner: <OwnerCreateRoomPage facilityId={facilityId} />,
  })
}
