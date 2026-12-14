import {
  redirectLegacyLink,
  type FacilitySearch,
} from "@/app/(main)/facility/legacy-links"
import { ManagerFacilityRoomPage } from "@/components/screens/manager/facility/ManagerFacilityRoomPage"
import { OwnerFacilityRoomPage } from "@/components/screens/owner/facility/OwnerFacilityRoomPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface FacilityRoomPageProps {
  searchParams: FacilitySearch
  params: Promise<{
    facilityId: string
    roomId: string
  }>
}

export default async function FacilityRoomPage({
  params,
  searchParams,
}: FacilityRoomPageProps) {
  const role = await getAuthenticatedRole()
  await redirectLegacyLink("room", await params, searchParams)
  const { facilityId, roomId } = await params

  return renderRolePage(role, {
    owner: (
      <OwnerFacilityRoomPage
        facilityId={facilityId}
        roomId={roomId}
        canAddEquipment
      />
    ),
    manager: (
      <ManagerFacilityRoomPage facilityId={facilityId} roomId={roomId} />
    ),
  })
}
