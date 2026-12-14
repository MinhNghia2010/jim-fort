"use client"

import { ManagerRecordsSkeleton } from "@/components/loading/ManagerRecordsSkeleton"
import {
  SkeletonPage,
  SkeletonTabs,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const manager = useWorkspace()?.role === "manager"
  return (
    <SkeletonPage
      label="Loading subscriptions"
      title="Subscriptions"
      description={
        manager
          ? "Check membership status, final prices, and payment history."
          : "Check your memberships and pick up where you left off with setup or payment."
      }
    >
      <SkeletonTiles count={manager ? 4 : 3} description={false} />
      {manager ? (
        <ManagerRecordsSkeleton grouped />
      ) : (
        <MemberSubscriptionsSkeleton />
      )}
    </SkeletonPage>
  )
}

function MemberSubscriptionsSkeleton() {
  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
        <SkeletonLine className="h-4 w-32" lineClassName="h-7" />
        <Skeleton className="h-10 w-28" />
      </div>
      <SkeletonTabs />
      <div className="grid grid-cols-2 gap-2 border-b px-4 py-3 xl:grid-cols-[minmax(0,1fr)_auto_auto]">
        <Skeleton className="col-span-full h-9 xl:col-span-1" />
        <Skeleton className="h-10 xl:w-44" />
        <Skeleton className="h-9 xl:w-36" />
      </div>
      <div className="divide-y">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 lg:grid-cols-[minmax(0,1fr)_9rem_7rem_5.5rem_auto]"
          >
            <div>
              <SkeletonLine className="w-36" />
              <SkeletonLine className="h-2.5 w-24" lineClassName="h-4" />
            </div>
            <Skeleton className="col-start-1 row-start-2 h-6 w-24 lg:col-start-auto lg:row-start-auto" />
            <Skeleton className="col-start-1 row-start-3 h-3 w-16 lg:col-start-auto lg:row-start-auto" />
            <Skeleton className="h-3 w-16 justify-self-end" />
            <Skeleton className="col-start-2 row-span-2 row-start-2 h-8 w-24 lg:col-auto lg:row-auto" />
          </div>
        ))}
      </div>
    </Card>
  )
}
