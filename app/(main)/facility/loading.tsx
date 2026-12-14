import { SummaryTilesSkeleton } from "@/components/loading/SummaryTilesSkeleton"
import { getFacilityDirectory } from "./data"
import {
  SkeletonPage,
  SkeletonInfoCard,
} from "@/components/loading/PageSkeletons"

export default async function Loading() {
  const facilities = await getFacilityDirectory()
  return (
    <SkeletonPage label="Loading facilities" title="Facilities">
      <SummaryTilesSkeleton
        labels={["Locations", "Rooms", "Equipment", "Active members"]}
      />
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {facilities.map(({ id }) => (
          <SkeletonInfoCard key={id} avatar />
        ))}
      </div>
    </SkeletonPage>
  )
}
