import type { LucideIcon } from "lucide-react"
import { ArrowDown, ArrowUp } from "lucide-react"

import { RollingNumber } from "@/components/RollingNumber"
import { cn } from "@/lib/utils"

interface SummaryCardProps {
  title: string
  description?: string
  icon?: LucideIcon
  value: string | number
  growth?: number
  growthLabel?: string
  /** "emphasis" renders the dark tile used for the headline number. */
  variant?: "default" | "emphasis" | "muted"
  className?: string
}

export function SummaryCard({
  title,
  description,
  icon: Icon,
  value,
  growth,
  growthLabel = "vs last month",
  variant = "default",
  className,
}: SummaryCardProps) {
  const isEmphasis = variant === "emphasis"
  const isDown = growth !== undefined && growth < 0
  const GrowthIcon = isDown ? ArrowDown : ArrowUp

  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-card px-5 py-[1.125rem] text-card-foreground transition-[transform,box-shadow] duration-500 ease-out-quart hover:-translate-y-[3px] hover:shadow-lift",
        variant === "default" && "bg-card shadow-card",
        variant === "muted" && "bg-secondary",
        isEmphasis && "bg-primary text-primary-foreground shadow-lift",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            "text-[13px] leading-snug font-semibold",
            isEmphasis ? "text-primary-foreground/80" : "text-muted-foreground"
          )}
        >
          {title}
        </p>
        {Icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full",
              isEmphasis
                ? "bg-primary-foreground/12 text-primary-foreground"
                : "bg-foreground/[0.06] text-foreground"
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </span>
        ) : null}
      </div>
      <p className="font-heading text-[1.75rem] leading-none font-semibold tracking-[-0.02em] wrap-anywhere tabular-nums sm:text-[1.95rem]">
        <RollingNumber value={value} delay={150} />
      </p>
      {growth !== undefined ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
              isDown
                ? "bg-destructive-soft text-destructive"
                : "bg-success-soft text-success",
              isEmphasis &&
                (isDown
                  ? "bg-destructive/25 text-primary-foreground"
                  : "bg-success/30 text-primary-foreground")
            )}
          >
            <GrowthIcon aria-hidden="true" className="size-3" />
            {Math.abs(growth)}%
          </span>
          <span
            className={cn(
              "hidden sm:inline",
              isEmphasis
                ? "text-primary-foreground/65"
                : "text-muted-foreground"
            )}
          >
            {growthLabel}
          </span>
        </div>
      ) : null}
      {description ? (
        <p
          className={cn(
            "mt-auto text-xs",
            isEmphasis ? "text-primary-foreground/65" : "text-muted-foreground"
          )}
        >
          {description}
        </p>
      ) : null}
    </section>
  )
}
