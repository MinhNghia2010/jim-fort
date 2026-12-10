import { RollingNumber } from "@/components/RollingNumber"
import { cn } from "@/lib/utils"

interface MetricStripProps {
  label: string
  items: readonly {
    label: string
    value: string | number
    description?: string
  }[]
  className?: string
}

export function MetricStrip({ label, items, className }: MetricStripProps) {
  return (
    <dl
      aria-label={label}
      className={cn(
        "tile-stagger grid grid-cols-2 gap-3 md:gap-4",
        items.length === 3 && "lg:grid-cols-3",
        items.length >= 4 && "lg:grid-cols-4",
        className
      )}
    >
      {items.map((item, index) => {
        const isLead = index === 0

        return (
          <div
            key={item.label}
            className={cn(
              "flex min-w-0 flex-col gap-2 rounded-card px-5 py-[1.125rem] transition-[transform,box-shadow] duration-500 ease-out-quart hover:-translate-y-[3px] hover:shadow-lift",
              isLead
                ? "bg-primary text-primary-foreground shadow-lift"
                : "bg-card shadow-card"
            )}
          >
            <dt
              className={cn(
                "text-[13px] font-semibold",
                isLead ? "text-primary-foreground/80" : "text-muted-foreground"
              )}
            >
              {item.label}
            </dt>
            <dd className="flex flex-col gap-1.5">
              <span className="font-heading text-[1.6rem] leading-none font-semibold tracking-[-0.02em] wrap-anywhere tabular-nums sm:text-[1.75rem]">
                <RollingNumber
                  value={
                    typeof item.value === "number"
                      ? item.value.toLocaleString("en-US")
                      : item.value
                  }
                  delay={150 + index * 60}
                />
              </span>
              {item.description ? (
                <span
                  className={cn(
                    "text-xs leading-snug",
                    isLead
                      ? "text-primary-foreground/65"
                      : "text-muted-foreground"
                  )}
                >
                  {item.description}
                </span>
              ) : null}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
