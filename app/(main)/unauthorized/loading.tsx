import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Empty, EmptyContent, EmptyHeader } from "@/components/ui/empty"

export default function Loading() {
  return (
    <section className="delayed-reveal flex min-h-[60svh] items-center justify-center p-6">
      <span role="status" className="sr-only">
        Loading page
      </span>
      <Empty
        aria-busy="true"
        className="max-w-lg rounded-card bg-card shadow-card"
      >
        <EmptyHeader className="w-full">
          <Skeleton className="mb-2 size-11" />
          <SkeletonLine className="w-24" />
          <SkeletonLine className="w-full" lineClassName="h-6 w-full" />
          <SkeletonLine className="w-28" />
        </EmptyHeader>
        <EmptyContent>
          <BreadcrumbSkeleton />
        </EmptyContent>
      </Empty>
    </section>
  )
}
