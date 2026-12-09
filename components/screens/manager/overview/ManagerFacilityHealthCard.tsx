import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { formatPercent } from "@/lib/features/manager/overview/utils"
import type { EquipmentStatus } from "@/lib/owner-overview"

type EquipmentStatusCount = {
  count: number
  status: EquipmentStatus
}

const equipmentBarClass: Record<EquipmentStatus, string> = {
  active: "bg-none bg-success",
  maintenance: "bg-none bg-warning",
  broken: "bg-none bg-destructive",
  retired: "bg-none bg-muted-foreground",
}

type ManagerFacilityHealthCardProps = {
  activeStaffCount: number
  equipmentCounts: EquipmentStatusCount[]
  equipmentIssueCount: number
  equipmentTotal: number
  facilityCount: number
  roomCount: number
}

export function ManagerFacilityHealthCard({
  activeStaffCount,
  equipmentCounts,
  equipmentIssueCount,
  equipmentTotal,
  facilityCount,
  roomCount,
}: ManagerFacilityHealthCardProps) {
  const facilityMetrics = [
    { label: "Facilities", value: facilityCount },
    { label: "Rooms", value: roomCount },
    { label: "Active staff", value: activeStaffCount },
  ]

  return (
    <Card className="min-w-0 gap-0 py-0">
      <CardHeader className="border-b py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle role="heading" aria-level={2}>
              Facility health
            </CardTitle>
            <CardDescription className="mt-1">
              {equipmentIssueCount === 1
                ? "1 equipment issue"
                : `${equipmentIssueCount} equipment issues`}
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/facility">
              Facilities
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 py-4 sm:px-6">
        <dl className="grid grid-cols-3 gap-3 border-b pb-4">
          {facilityMetrics.map(({ label, value }) => (
            <div key={label} className="flex min-w-0 flex-col gap-1">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-heading text-xl leading-tight font-semibold tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <ul role="list" className="grid gap-3">
          {equipmentCounts.map((equipment) => (
            <li
              key={equipment.status}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3"
            >
              <StatusBadge
                status={equipment.status}
                className="w-fit"
                showDot
              />
              <Progress
                indicatorClassName={equipmentBarClass[equipment.status]}
                value={formatPercent(equipment.count, equipmentTotal)}
                aria-label={`${equipment.status} equipment share`}
              />
              <span className="min-w-5 text-right text-sm text-muted-foreground tabular-nums">
                {equipment.count}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
