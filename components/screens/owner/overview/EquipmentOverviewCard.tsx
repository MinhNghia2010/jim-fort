import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  { label: string; colorClass: string }
> = {
  active: { label: "Active", colorClass: "bg-chart-1" },
  maintenance: { label: "Maintenance", colorClass: "bg-warning" },
  broken: { label: "Broken", colorClass: "bg-destructive" },
  retired: { label: "Retired", colorClass: "bg-chart-4" },
}

export function EquipmentOverviewCard({
  rooms,
  statusCounts,
}: EquipmentOverviewCardProps) {
  const total = statusCounts.reduce((sum, item) => sum + item.count, 0)
  const max = Math.max(1, ...statusCounts.map((item) => item.count))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Equipment</CardTitle>
        <CardDescription>
          {total.toLocaleString("en-US")} machines in {rooms.length}{" "}
          {rooms.length === 1 ? "room" : "rooms"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5">
        <ul className="flex flex-col gap-3.5">
          {statusCounts.map(({ status, count }, index) => {
            const config = equipmentStatusConfig[status]

            return (
              <li
                key={status}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-[13px]"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      config.colorClass
                    )}
                  />
                  {config.label}
                </span>
                <span
                  aria-hidden="true"
                  className="h-2 overflow-hidden rounded-full bg-foreground/[0.06]"
                >
                  <span
                    className={cn(
                      "block h-full origin-left animate-grow-x rounded-full",
                      config.colorClass
                    )}
                    style={{
                      width: `${(count / max) * 100}%`,
                      animationDelay: `${250 + index * 70}ms`,
                    }}
                  />
                </span>
                <span className="text-right font-semibold tabular-nums">
                  {count.toLocaleString("en-US")}
                </span>
              </li>
            )
          })}
        </ul>
        {rooms.length ? (
          <ul className="mt-auto flex flex-wrap gap-1.5" aria-label="Rooms">
            {rooms.map((room) => (
              <li
                key={room}
                className="rounded-full bg-foreground/[0.06] px-3 py-1 text-xs font-semibold"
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
