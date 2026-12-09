import type { LucideIcon } from "lucide-react"
import { TrendingDown, TrendingUp } from "lucide-react"

import { CountUp } from "@/components/motion/CountUp"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface SummaryCardProps {
  title: string
  description: string
  icon: LucideIcon
  value: string | number
  growth?: number
  growthLabel?: string
  variant?: "default" | "emphasis"
  className?: string
}

export function SummaryCard({
  title,
  description,
  icon: Icon,
  value,
  growth,
  growthLabel = "vs previous month",
  variant = "default",
  className,
}: SummaryCardProps) {
  const isEmphasis = variant === "emphasis"
  const isDecline = growth !== undefined && growth < 0
  const GrowthIcon = isDecline ? TrendingDown : TrendingUp

  return (
    <Card
      className={cn(
        "lift-on-hover relative min-w-0",
        isEmphasis &&
          "bg-sidebar text-white ring-sidebar-border before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-brand",
        className
      )}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-2 px-4 sm:gap-3 sm:px-5">
        <div className="min-w-0">
          <CardTitle
            className={cn(
              "text-base",
              isEmphasis ? "text-white" : "text-card-foreground"
            )}
          >
            {title}
          </CardTitle>
          <CardDescription
            className={cn(
              "hidden sm:block",
              isEmphasis ? "text-sidebar-foreground" : "text-muted-foreground"
            )}
          >
            {description}
          </CardDescription>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-10",
            isEmphasis
              ? "bg-brand text-brand-foreground"
              : "bg-accent text-accent-foreground"
          )}
        >
          <Icon className="size-4 sm:size-5" />
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4 sm:px-5">
        <p className="font-heading text-[1.75rem] leading-none font-bold tracking-tight wrap-anywhere tabular-nums sm:text-4xl">
          <CountUp value={value} />
        </p>
        {growth !== undefined && (
          <div
            className={cn(
              "flex items-center gap-1.5 text-xs",
              isEmphasis ? "text-sidebar-foreground" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold",
                isEmphasis
                  ? isDecline
                    ? "bg-red-500/15 text-red-300"
                    : "bg-green-500/15 text-green-300"
                  : isDecline
                    ? "bg-destructive/10 text-destructive"
                    : "bg-success/10 text-success"
              )}
            >
              <GrowthIcon aria-hidden="true" className="size-3.5" />
              {isDecline ? "−" : "+"}
              {Math.abs(growth)}%
            </span>
            <span className="hidden sm:inline">{growthLabel}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
