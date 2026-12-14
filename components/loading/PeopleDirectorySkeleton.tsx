"use client"
import { SummaryTilesSkeleton } from "@/components/loading/SummaryTilesSkeleton"
import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton } from "@/components/loading/Skeleton"
import { PeopleDirectory } from "@/components/table/PeopleDirectory"
import { useWorkspace } from "@/components/WorkspaceContext"

export function PeopleDirectorySkeleton({
  staff = false,
}: {
  staff?: boolean
}) {
  const role = useWorkspace()?.role
  return (
    <SkeletonPage
      label={staff ? "Loading staff" : "Loading members"}
      title={staff ? "Staffs" : "Members"}
    >
      <PeopleDirectory
        filters={
          <div
            data-slot="status-tabs"
            className="flex gap-1.5 overflow-hidden py-0.5"
          >
            {[
              "w-[74px]",
              "w-[99px]",
              "w-[112px]",
              "w-[107px]",
              "w-[119px]",
            ].map((width) => (
              <Skeleton
                key={width}
                className={`h-8 shrink-0 rounded-full ${width}`}
              />
            ))}
          </div>
        }
        actions={
          <>
            <Skeleton className="h-10 w-32 rounded-full" />
            {!staff && role === "manager" && (
              <Skeleton className="h-10 w-36 rounded-full" />
            )}
          </>
        }
        summary={
          <SummaryTilesSkeleton
            labels={
              staff
                ? ["Total staff", "Active staff", "On leave", "Staff roles"]
                : ["Members", "Active members", "New this month", "Churned"]
            }
          />
        }
      >
        <div className="table-toolbar">
          <div className="table-heading">
            <Skeleton className="h-5 w-32" />
            <div className="table-tools">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-9 rounded-full" />
              ))}
            </div>
          </div>
        </div>
        <div data-slot="table-container">
          <div className="h-[38px] border-y bg-[var(--surface-2)]" />
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="flex h-[52px] items-center gap-3 border-b px-5"
            >
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-1/5" />
              <Skeleton className="ml-auto hidden h-4 w-1/4 sm:block" />
              <Skeleton className="ml-auto h-4 w-16" />
              <Skeleton className="size-6 rounded-full" />
            </div>
          ))}
        </div>
      </PeopleDirectory>
    </SkeletonPage>
  )
}
