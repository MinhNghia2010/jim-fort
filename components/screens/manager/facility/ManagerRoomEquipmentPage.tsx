import { OwnerRoomEquipmentPage } from "@/components/screens/owner/facility/OwnerRoomEquipmentPage"

interface ManagerRoomEquipmentPageProps {
  facilityId: string
  roomId: string
}

export function ManagerRoomEquipmentPage({
  facilityId,
  roomId,
}: ManagerRoomEquipmentPageProps) {
  return <OwnerRoomEquipmentPage facilityId={facilityId} roomId={roomId} />
}
