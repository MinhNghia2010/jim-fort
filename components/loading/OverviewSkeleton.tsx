import { ManagerRecordsSkeleton } from "@/components/loading/ManagerRecordsSkeleton"
import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonList,
  SkeletonPage,
  SkeletonTiles,
} from "@/components/loading/PageSkeletons"
import {
  Skeleton,
  SkeletonLine,
  SkeletonText,
} from "@/components/loading/Skeleton"
import type { Role } from "@/lib/routes"
import { cn } from "@/lib/utils"

const emphasis =
  "bg-primary text-primary-foreground shadow-lift [--skeleton-sheen:color-mix(in_oklab,var(--primary-foreground)_14%,transparent)] [--skeleton-tone:14%]"

const tileTones = [
  emphasis,
  "bg-card shadow-card",
  "bg-secondary",
  "bg-secondary",
]
const titles = {
  owner: ["Total revenue", "This month", "Active members", "Active plans"],
  manager: [
    "Pending requests",
    "Active members",
    "New this month",
    "Revenue this month",
  ],
  member: ["Next session", "Active plans", "Total paid", "Feedback sent"],
}

const valueWidths = {
  owner: ["w-28", "w-24", "w-14", "w-14"],
  manager: ["w-12", "w-16", "w-12", "w-24"],
  member: ["w-20", "w-10", "w-24", "w-10"],
}

function OverviewTiles({ role }: { role: Role }) {
  if (role === "pt") return <SkeletonTiles description={false} />

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      {tileTones.map((tone, index) => (
        <div
          key={index}
          className={cn(
            "flex min-w-0 flex-col gap-3 rounded-card px-5 py-[1.125rem]",
            tone
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 text-[13px] leading-snug font-semibold">
              <SkeletonText>{titles[role][index]}</SkeletonText>
            </p>
            <Skeleton className="size-8 shrink-0" />
          </div>
          <Skeleton
            className={cn(
              "h-7 max-w-full rounded-lg sm:h-[1.95rem]",
              valueWidths[role][index]
            )}
          />
          {role === "owner" && index < 3 && <Skeleton className="h-5 w-14" />}
          <SkeletonLine
            className="h-2.5 w-28 max-w-full"
            lineClassName="mt-auto h-4"
          />
        </div>
      ))}
    </div>
  )
}

function BarChart() {
  return (
    <SkeletonCard>
      <SkeletonCardHeader actions={1} />
      <div className="mt-auto flex h-[230px] items-end justify-evenly gap-3 px-8 pb-8">
        {["h-[45%]", "h-[72%]", "h-[56%]", "h-[88%]", "h-[64%]"].map(
          (height) => (
            <Skeleton key={height} className={cn("max-w-11 flex-1", height)} />
          )
        )}
      </div>
    </SkeletonCard>
  )
}

function Breakdown({ progress = false }: { progress?: boolean }) {
  const widths = progress
    ? ["w-24", "w-20", "w-16", "w-24"]
    : ["w-24", "w-16", "w-20"]
  return (
    <div className={progress ? "grid gap-3" : "divide-y"}>
      {widths.map((width, index) => (
        <div
          key={index}
          className={cn(
            "flex items-center justify-between gap-3",
            !progress && "h-11"
          )}
        >
          <SkeletonLine className={width} />
          {progress && <Skeleton className="h-2 flex-1" />}
          <Skeleton className={progress ? "h-3 w-6" : "h-5 w-16"} />
        </div>
      ))}
    </div>
  )
}

function EquipmentCard({ manager = false }: { manager?: boolean }) {
  return (
    <SkeletonCard>
      <SkeletonCardHeader
        actions={manager ? 1 : 0}
        className={manager ? "border-b pb-5 sm:px-6" : undefined}
      />
      {manager && (
        <div className="grid grid-cols-3 gap-2 px-5 sm:px-6">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-[74px] rounded-2xl" />
          ))}
        </div>
      )}
      <div className="px-5">
        <Breakdown progress />
      </div>
    </SkeletonCard>
  )
}

function OwnerPanels() {
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,2fr)]">
        <SkeletonCard className={cn("px-5", emphasis)}>
          <SkeletonLine className="w-28" lineClassName="h-[1lh] text-[15px]" />
          <div className="relative mx-auto aspect-[260/140] w-full max-w-72">
            <div className="absolute inset-x-[5%] top-[8%] bottom-[8%] overflow-hidden">
              <Skeleton className="aspect-square">
                <div className="absolute inset-[10%] rounded-full bg-primary" />
              </Skeleton>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2">
              <Skeleton className="h-8 w-14 rounded-lg" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <SkeletonLine className="w-40" />
            <SkeletonLine
              className="h-2.5 w-5/6"
              lineClassName="h-[1lh] text-xs leading-relaxed"
            />
          </div>
          <SkeletonLine
            className="w-24"
            lineClassName="mt-auto h-[1lh] text-[13px]"
          />
        </SkeletonCard>
        <BarChart />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <BarChart />
        <SkeletonCard>
          <SkeletonCardHeader />
          <div className="flex flex-1 items-center gap-5 px-5">
            <div className="grid min-w-0 flex-1 gap-3">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <SkeletonLine className="w-full" />
              <SkeletonLine className="w-3/4" />
            </div>
            <Skeleton className="size-32 sm:size-40">
              <div className="absolute inset-5 rounded-full bg-card" />
            </Skeleton>
          </div>
        </SkeletonCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard>
          <SkeletonCardHeader actions={1} />
          <div className="grid gap-3 px-5">
            <Skeleton className="h-9 rounded-xl" />
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-3/4" />
            <SkeletonLine className="w-1/2" />
          </div>
        </SkeletonCard>
        <EquipmentCard />
      </div>
    </>
  )
}

function ManagerPanels() {
  return (
    <>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ManagerRecordsSkeleton preview />
        <EquipmentCard manager />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <BarChart />
        <BarChart />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <SkeletonCard>
          <SkeletonCardHeader />
          <div className="px-5">
            <Breakdown progress />
          </div>
        </SkeletonCard>
        <SkeletonCard>
          <SkeletonCardHeader description={false} />
          <div className="px-5">
            <Breakdown />
          </div>
        </SkeletonCard>
        <SkeletonCard className="lg:col-span-2 2xl:col-span-1">
          <SkeletonCardHeader actions={1} />
          <SkeletonList rows={3} />
        </SkeletonCard>
      </div>
    </>
  )
}

function TrainingPanels({ trainer }: { trainer: boolean }) {
  return (
    <div
      className={cn(
        "grid items-start gap-4",
        trainer
          ? "xl:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)]"
          : "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
      )}
    >
      <SkeletonCard className={trainer ? "gap-0 py-0" : "gap-3"}>
        <SkeletonCardHeader
          description={false}
          actions={1}
          className={trainer ? "border-b py-4" : undefined}
        />
        <SkeletonList rows={trainer ? 5 : 3} />
      </SkeletonCard>
      {trainer ? (
        <div className="grid min-w-0 gap-4">
          <SkeletonCard className="gap-0 py-0">
            <SkeletonCardHeader className="border-b py-4" />
            <SkeletonList rows={3} />
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonCardHeader actions={1} />
          </SkeletonCard>
        </div>
      ) : (
        <SkeletonCard className="gap-3">
          <SkeletonCardHeader description={false} actions={1} />
          <div className="grid gap-3 px-5">
            <SkeletonLine className="w-36" />
            <SkeletonLine className="h-4 w-44" lineClassName="h-6" />
            <Skeleton className="h-10 w-36" />
            <div className="border-t">
              <Breakdown />
            </div>
          </div>
        </SkeletonCard>
      )}
    </div>
  )
}

export function OverviewSkeleton({ role }: { role: Role }) {
  return (
    <SkeletonPage
      label="Loading overview"
      title="Overview"
      description={false}
      actions={role === "pt" ? 1 : role === "member" ? 3 : 2}
    >
      <OverviewTiles role={role} />
      {role === "owner" && <OwnerPanels />}
      {role === "manager" && <ManagerPanels />}
      {(role === "member" || role === "pt") && (
        <TrainingPanels trainer={role === "pt"} />
      )}
    </SkeletonPage>
  )
}
