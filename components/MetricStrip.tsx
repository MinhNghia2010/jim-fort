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
        "grid grid-cols-2 gap-x-5 gap-y-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-5",
        items.length === 3 && "sm:grid-cols-3",
        items.length > 3 && "lg:grid-cols-4",
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-sm font-medium">{item.label}</dt>
          <dd className="mt-1 flex flex-col gap-1">
            <span className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums">
              {typeof item.value === "number"
                ? item.value.toLocaleString("en-US")
                : item.value}
            </span>
            {item.description ? (
              <span className="text-sm leading-snug text-muted-foreground">
                {item.description}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}
