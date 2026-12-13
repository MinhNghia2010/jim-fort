import { OwnerFacilityRoomPage } from "@/components/screens/owner/facility/OwnerFacilityRoomPage"

interface ManagerFacilityRoomPageProps {
  facilityId: string
  roomId: string
}

export function ManagerFacilityRoomPage({
  facilityId,
  roomId,
}: ManagerFacilityRoomPageProps) {
  return <OwnerFacilityRoomPage facilityId={facilityId} roomId={roomId} />
}
