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
        "grid grid-cols-2 gap-x-6 gap-y-5 rounded-xl bg-card p-5 text-card-foreground shadow-card ring-1 ring-border sm:p-6",
        items.length === 3 && "sm:grid-cols-3",
        items.length > 3 && "lg:grid-cols-4",
        className
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-col border-l-2 border-border pl-3 first:border-brand"
        >
          <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {item.label}
          </dt>
          <dd className="mt-2 flex flex-col gap-1">
            <span className="font-heading text-3xl leading-none font-bold tracking-tight wrap-anywhere tabular-nums">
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
