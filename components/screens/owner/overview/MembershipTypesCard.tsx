"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { MembershipDistributionChart } from "@/components/screens/owner/memberships/MembershipDistributionChart"
import type { MembershipTypeMetric } from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

interface MembershipTypesCardProps {
  memberships: readonly MembershipTypeMetric[]
  totalActive: number
}

export function MembershipTypesCard({
  memberships,
  totalActive,
}: MembershipTypesCardProps) {
  const [active, select] = useState<number | null>(null)
  const distribution = memberships.map((membership) => ({
    name: membership.label,
    value: membership.count,
    color: membership.color,
  }))
  const leader = memberships.reduce<MembershipTypeMetric | undefined>(
    (best, item) => (!best || item.count > best.count ? item : best),
    undefined
  )

  const center = active === null ? leader : memberships[active]
  return (
    <Card>
      <CardHeader>
        <CardTitle>Membership mix</CardTitle>
        <CardDescription>Active plans by type</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {memberships.length ? (
          <div className="flex flex-1 items-center gap-5">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <p className="flex items-baseline gap-2">
                <span className="font-heading text-[1.9rem] leading-none font-semibold tracking-[-0.02em] tabular-nums">
                  {totalActive.toLocaleString("en-US")}
                </span>
                <span className="text-xs text-muted-foreground">active</span>
              </p>
              <ul className="flex flex-col gap-0.5">
                {memberships.map((membership, index) => (
                  <li key={membership.label}>
                    <button
                      type="button"
                      className="chart-key flex w-full min-w-0 items-center gap-2.5 text-[13px]"
                      aria-pressed={index === active}
                      title={membership.label}
                      onPointerEnter={() => select(index)}
                      onPointerLeave={() => select(null)}
                      onFocus={() => select(index)}
                      onBlur={() => select(null)}
                      onClick={() => select(index)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") select(null)
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-2.5 shrink-0 rounded-[3px]",
                          membership.dotColorClass
                        )}
                      />
                      <span className="truncate">{membership.label}</span>
                      <span className="ml-auto font-semibold tabular-nums">
                        {membership.count.toLocaleString("en-US")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <MembershipDistributionChart
              data={distribution}
              active={active}
              select={select}
              centerValue={center ? `${center.percentage}%` : undefined}
              centerLabel={center?.label}
              className="size-32 sm:size-40"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No active plans yet.</p>
        )}
      </CardContent>
    </Card>
  )
}
