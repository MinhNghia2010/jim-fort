"use client"

import {
  SkeletonPage,
  TablePageSkeleton,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const role = useWorkspace()?.role
  const owner = role === "owner"
  if (role !== "member") {
    return (
      <TablePageSkeleton
        label="Loading plans"
        eyebrow
        title="Memberships"
        description={
          owner
            ? "Plans, pricing, active members, and paid package revenue."
            : "Plans, pricing, and paid package revenue."
        }
        tiles={{
          labels: [
            "Active members",
            "PT members",
            "Non-PT members",
            "Paid revenue this month",
          ],
          captions: [
            "Activations this month",
            "Activations this month",
            "Activations this month",
            "Paid payments this month",
          ],
        }}
        table={{
          columns: owner ? 8 : 7,
          actions: owner ? 1 : 0,
          filters: "plans",
          rows: 5,
        }}
      />
    )
  }
  return (
    <SkeletonPage
      label="Loading plans"
      title="Membership plans"
      description="Compare gym access and personal training plans by facility."
    >
      <div className="flex flex-col gap-3">
        <SkeletonLine className="h-4 w-48" lineClassName="h-7" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Card key={index}>
              <CardHeader>
                <SkeletonLine className="h-2.5 w-24" lineClassName="h-4" />
                <SkeletonLine className="h-4 w-36" lineClassName="h-6" />
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3">
                <Skeleton className="h-9 w-32 rounded-xl" />
                <SkeletonLine className="w-full" />
                <SkeletonLine className="w-2/3" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-10 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </SkeletonPage>
  )
}
