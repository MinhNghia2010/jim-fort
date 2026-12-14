import {
  redirectLegacyLink,
  type FacilitySearch,
} from "@/app/(main)/facility/legacy-links"
import { OwnerCreateEquipmentPage } from "@/components/screens/owner/facility/OwnerCreateEquipmentPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface CreateRoomEquipmentPageProps {
  searchParams: FacilitySearch
  params: Promise<{
    facilityId: string
    roomId: string
  }>
}

export default async function CreateRoomEquipmentPage({
  params,
  searchParams,
}: CreateRoomEquipmentPageProps) {
  const role = await getAuthenticatedRole()
  await redirectLegacyLink("createEquipment", await params, searchParams)
  const { facilityId, roomId } = await params

  return renderRolePage(role, {
    owner: <OwnerCreateEquipmentPage facilityId={facilityId} roomId={roomId} />,
  })
}
