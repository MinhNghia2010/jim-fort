"use client"
import { SkeletonPage, SkeletonTiles } from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"
export default function Loading() {
  const role = useWorkspace()?.role
  return (
    <SkeletonPage label="Loading member" back>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Skeleton className="h-10 w-28 rounded-full" />
        {role !== "manager" && <Skeleton className="h-10 w-28 rounded-full" />}
        {role === "pt" && <Skeleton className="h-10 w-28 rounded-full" />}
      </div>
      <Card className="flex-row flex-wrap items-center justify-between gap-5 p-5 sm:p-6">
        <div className="flex min-w-0 flex-[1_1_420px] items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-20 w-32" />
      </Card>
      <div className="max-lg:[&>div>div:last-child]:col-span-2">
        <SkeletonTiles count={3} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {["Spend", "About"].map((section) => (
          <Card key={section} className="px-5">
            <Skeleton className="h-5 w-32" />
            <Skeleton
              className={section === "Spend" ? "min-h-52 grow" : "h-64"}
            />
          </Card>
        ))}
        {["Subscriptions", "Sessions"].map((section) => (
          <Card key={section} className="px-5">
            <Skeleton className="h-5 w-36" />
            <div className="divide-y">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex h-16 items-center justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
            <Skeleton className="mx-auto h-8 w-28 rounded-full" />
          </Card>
        ))}
      </div>
    </SkeletonPage>
  )
}
