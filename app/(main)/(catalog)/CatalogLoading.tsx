"use client"

import { usePathname } from "next/navigation"

import { DirectoryFallback } from "@/components/loading/DirectoryFallback"
import { CatalogSkeleton } from "@/components/loading/CatalogSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function CatalogLoading() {
  const pathname = usePathname()
  const role = useWorkspace()?.role
  const title = pathname === "/vouchers" ? "Vouchers" : "Plans"
  return (
    <DirectoryFallback key={pathname} label={`Loading ${title.toLowerCase()}`}>
      {role === "member" ? (
        <MemberPlansSkeleton />
      ) : (
        <CatalogSkeleton title={title} />
      )}
    </DirectoryFallback>
  )
}

function MemberPlansSkeleton() {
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
