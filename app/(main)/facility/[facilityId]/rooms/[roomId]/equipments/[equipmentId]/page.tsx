import {
  redirectLegacyLink,
  type FacilitySearch,
} from "@/app/(main)/facility/legacy-links"
import { ManagerEquipmentDetailPage } from "@/components/screens/manager/facility/ManagerEquipmentDetailPage"
import { OwnerEquipmentDetailPage } from "@/components/screens/owner/facility/OwnerEquipmentDetailPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface EquipmentDetailPageProps {
  searchParams: FacilitySearch
  params: Promise<{
    facilityId: string
    roomId: string
    equipmentId: string
  }>
}

export default async function EquipmentDetailPage({
  params,
  searchParams,
}: EquipmentDetailPageProps) {
  const role = await getAuthenticatedRole()
  await redirectLegacyLink("equipment", await params, searchParams)
  const { facilityId, roomId, equipmentId } = await params

  return renderRolePage(role, {
    owner: (
      <OwnerEquipmentDetailPage
        facilityId={facilityId}
        roomId={roomId}
        equipmentId={equipmentId}
      />
    ),
    manager: (
      <ManagerEquipmentDetailPage
        facilityId={facilityId}
        roomId={roomId}
        equipmentId={equipmentId}
      />
    ),
  })
}
