import { OwnerEquipmentDetailPage } from "@/components/screens/owner/facility/OwnerEquipmentDetailPage"

interface ManagerEquipmentDetailPageProps {
  facilityId: string
  roomId: string
  equipmentId: string
}

export function ManagerEquipmentDetailPage({
  facilityId,
  roomId,
  equipmentId,
}: ManagerEquipmentDetailPageProps) {
  return (
    <OwnerEquipmentDetailPage
      facilityId={facilityId}
      roomId={roomId}
      equipmentId={equipmentId}
      canManageEquipment
    />
  )
}
