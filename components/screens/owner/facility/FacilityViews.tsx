import { Plus } from "lucide-react"
import type { ReactNode } from "react"
import Link from "@/components/WorkspaceLink"
import { Card, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { EquipmentRing } from "./EquipmentRing"
import type { RoomEquipmentStatus } from "./OwnerRoomEquipmentTable"

export function RoomActions({
  roomHref,
  inventoryHref,
  inventory = false,
  createHref,
}: {
  roomHref: string
  inventoryHref: string
  inventory?: boolean
  createHref?: string
}) {
  return (
    <>
      <nav
        aria-label="Room views"
        className="flex rounded-full bg-[var(--well)] p-1"
      >
        {[
          { label: "Overview", href: roomHref, current: !inventory },
          { label: "Equipment", href: inventoryHref, current: inventory },
        ].map(({ label, href, current }) => (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className="rounded-full px-4 py-2 text-[13px] leading-tight font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:bg-[var(--glass-3)] aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
          >
            {label}
          </Link>
        ))}
      </nav>
      {createHref && (
        <Button asChild>
          <Link href={createHref} scroll={false}>
            <Plus />
            Add equipment
          </Link>
        </Button>
      )}
    </>
  )
}

export function Facts({
  title,
  items,
  children,
}: {
  title: string
  items: [string, ReactNode][]
  children?: ReactNode
}) {
  return (
    <Card className="gap-3 px-5">
      <CardTitle>{title}</CardTitle>
      {children}
      <dl className="divide-y text-[13px]">
        {items.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 last:pb-0"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 flex-[1_1_8rem] text-right font-medium wrap-anywhere tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

const segments = [
  ["active", "var(--success)"],
  ["maintenance", "var(--warning)"],
  ["broken", "var(--destructive)"],
  ["retired", "var(--muted-foreground)"],
] as const

export function EquipmentHealth({
  counts,
}: {
  counts: Record<RoomEquipmentStatus, number>
}) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0)
  return (
    <Card id="equipment-health" className="scroll-mt-24 px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Equipment status</CardTitle>
        <span className="text-xs text-muted-foreground">{total} total</span>
      </div>
      <div className="flex grow flex-wrap items-center justify-center gap-6 py-2">
        <EquipmentRing
          data={segments.map(([status, color]) => ({
            name: status[0].toUpperCase() + status.slice(1),
            value: counts[status],
            color,
          }))}
          total={total}
        />
      </div>
    </Card>
  )
}
