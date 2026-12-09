import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type {
  EquipmentStatus,
  EquipmentStatusCount,
} from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

interface EquipmentOverviewCardProps {
  rooms: readonly string[]
  statusCounts: readonly EquipmentStatusCount[]
}

const equipmentStatusConfig: Record<
  EquipmentStatus,
  { label: string; dotClass: string; barClass: string }
> = {
  active: {
    label: "Active",
    dotClass: "bg-success",
    barClass: "bg-none bg-success",
  },
  maintenance: {
    label: "Maintenance",
    dotClass: "bg-warning",
    barClass: "bg-none bg-warning",
  },
  broken: {
    label: "Broken",
    dotClass: "bg-destructive",
    barClass: "bg-none bg-destructive",
  },
  retired: {
    label: "Retired",
    dotClass: "bg-muted-foreground",
    barClass: "bg-none bg-muted-foreground",
  },
}

function getPercentage(count: number, total: number) {
  if (!total) return 0

  return Math.round((count / total) * 1000) / 10
}

export function EquipmentOverviewCard({
  rooms,
  statusCounts,
}: EquipmentOverviewCardProps) {
  const total = statusCounts.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Equipment</CardTitle>
        <CardDescription>
          {total.toLocaleString("en-US")} machines
          {rooms.length ? ` in ${rooms.length} rooms` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <ul className="flex flex-col gap-3.5">
          {statusCounts.map(({ status, count }) => {
            const config = equipmentStatusConfig[status]
            const percentage = getPercentage(count, total)

            return (
              <li
                key={status}
                className="grid grid-cols-[7rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn("size-2 rounded-full", config.dotClass)}
                  />
                  {config.label}
                </span>
                <Progress
                  value={percentage}
                  indicatorClassName={config.barClass}
                  aria-label={`${config.label} equipment: ${count} (${percentage}%)`}
                />
                <span className="text-right font-semibold tabular-nums">
                  {count}
                </span>
              </li>
            )
          })}
        </ul>
        {rooms.length ? (
          <ul aria-label="Rooms" className="flex flex-wrap gap-1.5">
            {rooms.map((room) => (
              <li
                key={room}
                className="rounded-full border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
              >
                {room}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  )
}
