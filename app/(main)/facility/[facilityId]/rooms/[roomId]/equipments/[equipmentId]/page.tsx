import { ManagerEquipmentDetailPage } from "@/components/screens/manager/facility/ManagerEquipmentDetailPage"
import { OwnerEquipmentDetailPage } from "@/components/screens/owner/facility/OwnerEquipmentDetailPage"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

interface EquipmentDetailPageProps {
  params: Promise<{
    facilityId: string
    roomId: string
    equipmentId: string
  }>
}

export default async function EquipmentDetailPage({
  params,
}: EquipmentDetailPageProps) {
  const role = await getAuthenticatedRole()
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
