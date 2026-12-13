import { OwnerFacilityDetailPage } from "@/components/screens/owner/facility/OwnerFacilityDetailPage"

interface ManagerFacilityDetailPageProps {
  facilityId: string
}

export function ManagerFacilityDetailPage({
  facilityId,
}: ManagerFacilityDetailPageProps) {
  return <OwnerFacilityDetailPage facilityId={facilityId} />
}
