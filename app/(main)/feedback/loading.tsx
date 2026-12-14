"use client"

import {
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
  TablePageSkeleton,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  if (useWorkspace()?.role !== "member") {
    return (
      <TablePageSkeleton
        label="Loading feedback"
        title="Feedback"
        description="Review member facility feedback and manager responses."
        tiles={{
          captions: [
            "Facility feedback records",
            "Feedback with manager response",
            "Waiting for a manager response",
            "Rated feedback only",
          ],
        }}
        table={{ columns: 6 }}
      />
    )
  }
  return (
    <SkeletonPage
      label="Loading feedback"
      title="Facility feedback"
      description="Send a message to your gym and read replies from its manager."
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Card>
          <SkeletonCardHeader />
          <CardContent className="grid gap-3">
            <SkeletonField />
            <SkeletonField />
            <SkeletonField tall />
            <div className="w-24">
              <SkeletonField />
            </div>
            <Skeleton className="mt-1 h-10 w-full sm:w-32" />
          </CardContent>
        </Card>
        <Card className="gap-0 py-0">
          <SkeletonCardHeader description={false} className="py-4" />
          {[0, 1, 2].map((index) => (
            <div key={index} className="grid gap-3 border-t p-4">
              <SkeletonLine className="w-48" />
              <SkeletonLine className="w-5/6" />
              <Skeleton className="h-14 rounded-2xl" />
            </div>
          ))}
        </Card>
      </div>
    </SkeletonPage>
  )
}
