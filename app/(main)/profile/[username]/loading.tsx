"use client"

import { SkeletonPage } from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { useWorkspace } from "@/components/WorkspaceContext"

function Heading() {
  return (
    <div>
      <SkeletonLine className="w-24" lineClassName="h-[22px]" />
      <SkeletonLine className="w-64" />
    </div>
  )
}

export default function Loading() {
  const member = useWorkspace()?.role === "member"
  return (
    <SkeletonPage label="Loading settings" title="Settings">
      <div className="grid min-w-0 gap-4">
        <Skeleton
          className={member ? "h-[38px] w-[330px]" : "h-[38px] w-[222px]"}
        />
        <div className="settings-card">
          <Heading />
          <div className="grid min-w-0 items-start gap-[22px] md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="flex items-center gap-3 rounded-[14px] border bg-[var(--surface-2)] px-3.5 py-5 md:flex-col">
              <Skeleton className="size-18 shrink-0" />
              <div>
                <SkeletonLine className="w-24" />
                <SkeletonLine className="w-28" lineClassName="h-4" />
              </div>
            </div>
            <div className="settings-fields">
              {[0, 1, 2].map((i) => (
                <div className={i === 2 ? "col-span-full" : ""} key={i}>
                  <SkeletonLine
                    className="w-16"
                    lineClassName="mb-1.5 h-[19px]"
                  />
                  <Skeleton className="h-10 rounded-[14px]" />
                  {i === 2 && (
                    <SkeletonLine className="w-52" lineClassName="mt-1.5 h-4" />
                  )}
                </div>
              ))}
            </div>
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="settings-card">
          <Heading />
          <div>
            {[0, 1].map((i) => (
              <div className="settings-row" key={i}>
                <div>
                  <SkeletonLine className="w-16" />
                  <SkeletonLine className="w-52" />
                </div>
                <Skeleton className={i === 0 ? "h-[38px] w-28" : "h-11 w-96"} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonPage>
  )
}
