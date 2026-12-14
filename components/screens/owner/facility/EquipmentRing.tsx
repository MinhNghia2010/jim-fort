"use client"

import { useState } from "react"
import { StatusBadge } from "@/components/StatusBadge"
import {
  DistributionChart,
  type DistributionItem,
} from "@/components/screens/shared/DistributionChart"

export function EquipmentRing({
  data,
  total,
}: {
  data: DistributionItem[]
  total: number
}) {
  const [active, select] = useState<number | null>(null)
  const center = data[active ?? 0] ?? data[0]

  return (
    <>
      {!total ? (
        <div className="grid size-36 place-content-center rounded-full border-[14px] border-[var(--well)] text-center">
          <strong className="text-2xl font-semibold">—</strong>
          <span className="text-xs text-muted-foreground">Active</span>
        </div>
      ) : (
        <DistributionChart
          className="size-36"
          data={data}
          active={active}
          select={select}
          centerValue={`${Math.round((center.value / total) * 100)}%`}
          centerLabel={center.name}
        />
      )}
      <ul className="grid min-w-0 flex-[1_1_145px] gap-0.5">
        {data.map(({ name, value }, index) => (
          <li key={name}>
            <button
              type="button"
              className="chart-key flex w-full items-center justify-between gap-3 disabled:cursor-default"
              disabled={!value}
              aria-pressed={active === index}
              onPointerEnter={() => value && select(index)}
              onPointerLeave={() => select(null)}
              onFocus={() => select(index)}
              onBlur={() => select(null)}
              onClick={() => select(index)}
              onKeyDown={(event) => {
                if (event.key === "Escape") select(null)
              }}
            >
              <StatusBadge status={name} showDot />
              <span className="font-semibold tabular-nums">{value}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
