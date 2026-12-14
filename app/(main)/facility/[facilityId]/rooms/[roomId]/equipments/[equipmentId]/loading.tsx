"use client"

import {
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

function EquipmentValue() {
  return (
    <div>
      <SkeletonLine className="h-2.5 w-16" lineClassName="h-4" />
      <SkeletonLine className="w-28 max-w-full" />
    </div>
  )
}

export default function Loading() {
  const manager = useWorkspace()?.role === "manager"

  return (
    <SkeletonPage label="Loading equipment" back eyebrow>
      <SkeletonTiles />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card>
          <SkeletonCardHeader />
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <EquipmentValue key={index} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <SkeletonCardHeader />
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="rounded-2xl bg-muted/40 p-4 first:col-span-full"
              >
                <EquipmentValue />
              </div>
            ))}
          </CardContent>
        </Card>
        {manager ? (
          <Card>
            <SkeletonCardHeader />
            <CardContent className="flex flex-col gap-4">
              <SkeletonField />
              <SkeletonField tall />
              <Skeleton className="h-10 w-36" />
            </CardContent>
          </Card>
        ) : null}
        <Card className={manager ? undefined : "xl:col-span-2"}>
          <SkeletonCardHeader />
          <CardContent className="grid gap-3">
            {[0, 1].map((index) => (
              <div key={index} className="rounded-2xl border p-4">
                <EquipmentValue />
                <SkeletonLine className="w-2/3" lineClassName="mt-3 h-5" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </SkeletonPage>
  )
}
