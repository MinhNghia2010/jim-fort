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
        "tile-stagger grid grid-cols-2 gap-2.5 sm:gap-4",
        items.length === 3 && "lg:grid-cols-3",
        items.length >= 4 && "xl:grid-cols-4",
        className
      )}
    >
      {items.map((item, index) => (
        <div key={item.label} className="summary-metric">
          <dt className="text-[13px] leading-5 font-semibold opacity-80">
            {item.label}
          </dt>
          <dd className="grid gap-2">
            <span className="summary-value font-heading leading-tight font-semibold tracking-tight tabular-nums">
              <RollingNumber
                value={
                  typeof item.value === "number"
                    ? item.value.toLocaleString("en-US")
                    : item.value
                }
                delay={150 + index * 60}
              />
            </span>
            {item.description && (
              <span className="text-xs leading-5 opacity-75">
                {item.description}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
