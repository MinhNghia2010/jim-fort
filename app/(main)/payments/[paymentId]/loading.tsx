"use client"

import {
  SkeletonCardHeader,
  SkeletonFacts,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"
  return (
    <SkeletonPage label="Loading payment" title="Payment detail" back>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex items-start justify-between gap-3 border-b">
            <div className="grid min-w-0 gap-1">
              <SkeletonLine className="w-24" />
              <Skeleton className="h-9 w-36 rounded-lg" />
            </div>
            <Skeleton className="h-6 w-16" />
          </CardHeader>
          <CardContent className="grid gap-5">
            <SkeletonFacts count={2} className="sm:grid-cols-2" />
            <SkeletonFacts count={4} className="border-t pt-5 sm:grid-cols-2" />
          </CardContent>
        </Card>
        <Card>
          <SkeletonCardHeader />
          <SkeletonFacts count={3} className="grid-cols-2 px-5" />
          {!owner && (
            <CardFooter>
              <Skeleton className="h-10 w-40" />
            </CardFooter>
          )}
        </Card>
      </div>
    </SkeletonPage>
  )
}
