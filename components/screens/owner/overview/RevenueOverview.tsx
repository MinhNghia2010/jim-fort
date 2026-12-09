import { TrendingDown, TrendingUp } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { currencyFormatter } from "@/lib/owner-overview"

interface RevenueOverviewProps {
  totalRevenue: number
  previousRevenue: number
  revenueChange: number
  growth?: number
  periodLabel: string
}

export function RevenueOverview({
  totalRevenue,
  previousRevenue,
  revenueChange,
  growth,
  periodLabel,
}: RevenueOverviewProps) {
  const GrowthIcon =
    growth !== undefined && growth < 0 ? TrendingDown : TrendingUp

  return (
    <section
      aria-labelledby="owner-revenue"
      className="flex min-w-0 flex-col gap-2 rounded-xl border border-primary/15 bg-primary/5 px-4 py-5 sm:px-5"
    >
      <h2 id="owner-revenue" className="text-sm font-medium">
        Total gym revenue
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-heading text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl">
          {currencyFormatter.format(totalRevenue)}
        </p>
        {growth !== undefined && (
          <Badge variant={growth < 0 ? "destructive" : "secondary"}>
            {growth !== 0 ? (
              <GrowthIcon data-icon="inline-start" aria-hidden="true" />
            ) : null}
            <span className="sr-only">
              {growth < 0 ? "Down " : growth > 0 ? "Up " : ""}
            </span>
            {Math.abs(growth)}%
          </Badge>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{periodLabel}</p>
      <p className="border-t border-primary/15 pt-2 text-sm text-muted-foreground">
        Previous period {currencyFormatter.format(previousRevenue)}
        {revenueChange !== 0
          ? ` (${revenueChange > 0 ? "+" : "−"}${currencyFormatter.format(Math.abs(revenueChange))})`
          : ""}
      </p>
    </section>
  )
}
