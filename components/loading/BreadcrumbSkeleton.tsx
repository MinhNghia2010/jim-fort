import { Skeleton } from "@/components/loading/Skeleton"

export function BreadcrumbSkeleton({ depth = 2 }: { depth?: number }) {
  return (
    <div aria-hidden="true" className="flex h-8 items-center gap-3">
      {Array.from({ length: depth }, (_, index) => (
        <Skeleton key={index} className="h-3 w-16" />
      ))}
    </div>
  )
}
