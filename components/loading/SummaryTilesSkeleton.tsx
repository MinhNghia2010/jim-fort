import { Skeleton, SkeletonLine, SkeletonText } from "./Skeleton"
import { cn } from "@/lib/utils"

export function SummaryTilesSkeleton({
  labels,
  widths,
}: {
  labels: string[]
  widths?: string[]
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
      {labels.map((title, index) => (
        <div key={title} className="summary-metric">
          <h2 className="flex items-center gap-1 text-[13px] leading-[18px] font-semibold">
            <SkeletonText>{title}</SkeletonText>
            <span
              aria-hidden="true"
              className="skeleton size-5 shrink-0 rounded-full"
            />
          </h2>
          <div className="flex items-end justify-between gap-2">
            <div className="grid min-w-0 gap-2">
              <SkeletonLine
                className={cn("h-[0.8em]", widths?.[index] ?? "w-14")}
                lineClassName="summary-value h-[1lh] leading-tight"
              />
              <SkeletonLine className="w-24" />
            </div>
            <Skeleton className="summary-chart h-10 w-16 shrink-0 rounded-lg" />
          </div>
          <div className="mt-auto border-t border-dashed border-current/25 pt-2.5">
            <SkeletonLine
              className="w-20"
              lineClassName="h-[1lh] text-[13px]"
            />
          </div>
        </div>
      ))}
    </div>
  )
}
