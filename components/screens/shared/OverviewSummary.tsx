import Link from "next/link"
import { ArrowDown, ArrowUp, Info } from "lucide-react"
import type { ReactNode } from "react"

import { RollingNumber } from "@/components/RollingNumber"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
export function Bars({
  values,
  thin = false,
}: {
  values: number[]
  thin?: boolean
}) {
  const peak = Math.max(1, ...values)
  return (
    <div
      className={thin ? "flex h-[42px] gap-[3px]" : "flex h-[42px] gap-[5px]"}
    >
      {values.map((value, i) => (
        <span
          key={i}
          className={
            thin
              ? "w-[5px] rounded-sm bg-current/10"
              : "w-[13px] rounded-[5px] bg-current/10"
          }
        >
          <span className="flex h-full items-end">
            <span
              className="summary-bar w-full rounded-[4px] bg-current"
              style={{
                height: (Math.max(0, value) / peak) * 100 + "%",
                opacity: i === values.length - 1 ? 1 : 0.4,
                animationDelay: 250 + i * 45 + "ms",
              }}
            />
          </span>
        </span>
      ))}
    </div>
  )
}

export function Trend({ values }: { values: number[] }) {
  if (!values.length) return null
  const min = Math.min(...values)
  const span = Math.max(...values) - min
  const points = values.map((v, i) => [
    4 + (76 * i) / Math.max(values.length - 1, 1),
    span ? 34 - (28 * (v - min)) / span : 20,
  ])
  const line = points
    .map(([x, y], i) => (i ? "L" : "M") + x + " " + y)
    .join(" ")
  const [x, y] = points[points.length - 1]
  return (
    <svg className="chart-sweep" viewBox="0 0 84 40" width="84" height="40">
      <defs>
        <linearGradient id="summary-revenue-shade" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={line + " L" + x + " 40 L4 40 Z"}
        fill="url(#summary-revenue-shade)"
      />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle
        cx={x}
        cy={y}
        r="3"
        className="fill-card stroke-current"
        strokeWidth="2"
      />
    </svg>
  )
}

export function shareOf(count: number, total: number) {
  return total ? Math.round((100 * count) / total) : 0
}

export function Ring({ percent }: { percent: number }) {
  return (
    <div className="relative grid size-[46px] place-items-center text-[11px] font-semibold">
      <svg
        className="absolute inset-0 -rotate-90"
        viewBox="0 0 44 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
      >
        <circle cx="22" cy="22" r="17" opacity=".1" />
        {percent > 0 && (
          <circle
            className="summary-line"
            cx="22"
            cy="22"
            r="17"
            pathLength="100"
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
          />
        )}
      </svg>
      {percent}%
    </div>
  )
}

export function Metric({
  title,
  info,
  value,
  growth,
  caption,
  href,
  onAction,
  action,
  children,
}: {
  title: string
  info: string
  value: string | number
  growth?: number
  caption: string
  href: string
  onAction?: () => void
  action: string
  children: ReactNode
}) {
  const Direction = growth !== undefined && growth < 0 ? ArrowDown : ArrowUp
  return (
    <article className="summary-metric">
      <h2 className="flex items-center gap-1 text-[13px] leading-[18px] font-semibold opacity-80">
        {title}
        <Tooltip>
          <TooltipTrigger
            aria-label={info}
            className="grid size-5 shrink-0 cursor-help place-items-center rounded-full focus-visible:ring-2"
          >
            <Info size={13} />
          </TooltipTrigger>
          <TooltipContent className="max-w-60 rounded-xl">
            {info}
          </TooltipContent>
        </Tooltip>
      </h2>
      <div className="flex items-end justify-between gap-2">
        <div className="grid min-w-0 gap-2 wrap-anywhere">
          <p className="summary-value font-heading leading-tight font-semibold tracking-tight tabular-nums">
            <RollingNumber value={value} delay={150} />
          </p>
          <div className="flex min-h-5 flex-wrap items-center gap-1.5 text-xs">
            {growth !== undefined && (
              <span
                data-down={growth < 0}
                className="summary-change inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold"
              >
                {growth !== 0 && <Direction aria-hidden="true" size={12} />}
                <span className="sr-only">
                  {growth === 0 ? "Unchanged" : growth < 0 ? "Down" : "Up"}
                </span>
                {Math.abs(growth)}%
              </span>
            )}
            <span
              className={
                growth === undefined
                  ? "opacity-75"
                  : "hidden opacity-75 sm:inline"
              }
            >
              {caption}
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="summary-chart shrink-0">
          {children}
        </div>
      </div>
      <div className="mt-auto border-t border-dashed border-current/25 pt-2.5 text-[13px] font-semibold underline decoration-current/20 underline-offset-[3px] opacity-80 hover:decoration-current hover:opacity-100">
        {href.startsWith("#") ? (
          <a href={href} onClick={onAction} className="block">
            {action}
          </a>
        ) : (
          <Link href={href} className="block">
            {action}
          </Link>
        )}
      </div>
    </article>
  )
}

export function SummaryGrid({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={label}
      className="tile-stagger grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4"
    >
      {children}
    </section>
  )
}
