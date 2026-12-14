import { CatalogGrid } from "@/components/screens/owner/Catalog"
import { SkeletonPage } from "./PageSkeletons"
import { SummaryTilesSkeleton } from "./SummaryTilesSkeleton"
import { Skeleton } from "./Skeleton"
export function CatalogSkeleton({ title }: { title: string }) {
  return (
    <SkeletonPage
      label={`Loading ${title.toLowerCase()}`}
      title={title}
      actions={1}
    >
      <SummaryTilesSkeleton
        labels={
          title === "Vouchers"
            ? [
                "Discount impact",
                "Available vouchers",
                "Redemptions",
                "Redemption rate",
              ]
            : [
                "Revenue this month",
                "Active members",
                "Non-PT members",
                "PT members",
              ]
        }
      />
      <div className="flex flex-wrap justify-between gap-3">
        <Skeleton className="h-10 w-full rounded-full sm:w-80" />
        <Skeleton className="h-10 w-full rounded-full sm:w-96" />
      </div>
      <Skeleton className="h-8 w-64 rounded-full" />
      <CatalogGrid>
        {Array.from({ length: 10 }, (_, index) => (
          <Skeleton key={index} className="h-[270px] rounded-card" />
        ))}
      </CatalogGrid>
    </SkeletonPage>
  )
}
