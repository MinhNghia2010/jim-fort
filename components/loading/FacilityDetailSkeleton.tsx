import { SummaryTilesSkeleton } from "@/components/loading/SummaryTilesSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import { FacilityPanelsSkeleton } from "./FacilityPanelsSkeleton"

export default async function FacilityDetailSkeleton() {
  const owner = (await getAuthenticatedRole()) === "owner"
  return (
    <SkeletonPage
      label="Loading facility"
      back={<BreadcrumbSkeleton depth={2} />}
      actions={owner ? 1 : 0}
    >
      <SummaryTilesSkeleton
        labels={["Rooms", "Equipment", "Active staff", "Active members"]}
      />
      <FacilityPanelsSkeleton />
    </SkeletonPage>
  )
}
