"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { RollingNumber } from "@/components/RollingNumber"
import { cn } from "@/lib/utils"

interface PerformanceGaugeCardProps {
  title: string
  /** 0–100 */
  score: number
  scoreLabel: string
  headline: string
  detail: string
  linkHref?: string
  linkLabel?: string
  className?: string
}

const GAUGE_START_MS = 440
const TICKS = 38
const CX = 130
const CY = 128

function polar(radius: number, ratio: number) {
  const angle = Math.PI - ratio * Math.PI
  // Avoid sub-pixel differences in trigonometry between server and browser.
  return {
    x: Number((CX + radius * Math.cos(angle)).toFixed(4)),
    y: Number((CY - radius * Math.sin(angle)).toFixed(4)),
  }
}

// Only the highlighted range changes between renders.
const ticks = Array.from({ length: TICKS }, (_, index) => {
  const ratio = index / (TICKS - 1)
  const isMajor = index % 6 === 0
  return {
    ratio,
    isMajor,
    inner: polar(isMajor ? 100 : 104, ratio),
    outer: polar(116, ratio),
  }
})

export function PerformanceGaugeCard({
  title,
  score,
  scoreLabel,
  headline,
  detail,
  linkHref,
  linkLabel = "See details",
  className,
}: PerformanceGaugeCardProps) {
  const value = Math.max(0, Math.min(100, Math.round(score)))
  const knob = polar(98, value / 100)

  return (
    <section
      data-slot="card"
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-card bg-primary px-5 py-5 text-primary-foreground shadow-lift",
        className
      )}
    >
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <div className="relative mx-auto w-full max-w-[18rem]">
        <svg
          viewBox="0 0 260 140"
          className="w-full overflow-visible"
          role="img"
          aria-label={`${value} ${scoreLabel}`}
        >
          {ticks.map(({ ratio, isMajor, inner, outer }, index) => {
            const isOn = ratio <= value / 100

            return (
              <line
                key={index}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                strokeOpacity={isOn ? 0.95 : 0.22}
                className={isOn ? "gauge-tick-on" : undefined}
                style={
                  isOn
                    ? { animationDelay: `${GAUGE_START_MS + index * 22}ms` }
                    : undefined
                }
                strokeWidth={isMajor ? 2.5 : 2}
                strokeLinecap="round"
              />
            )
          })}
          <path
            d={`M ${polar(86, 0).x} ${polar(86, 0).y} A 86 86 0 0 1 ${polar(86, 1).x} ${polar(86, 1).y}`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.12}
            strokeWidth={10}
            strokeLinecap="round"
          />
          <g
            className="animate-pop"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              animationDelay: `${GAUGE_START_MS + Math.round((value / 100) * (TICKS - 1)) * 22}ms`,
            }}
          >
            <circle
              cx={knob.x}
              cy={knob.y}
              r={9}
              fill="currentColor"
              stroke="var(--primary)"
              strokeWidth={3}
            />
            <circle cx={knob.x} cy={knob.y} r={3} fill="var(--primary)" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="font-heading text-[2.4rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
            <RollingNumber value={value} delay={GAUGE_START_MS} />
          </span>
          <span className="mt-1 text-xs text-primary-foreground/65">
            {scoreLabel}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">{headline}</p>
        <p className="text-xs leading-relaxed text-primary-foreground/70">
          {detail}
        </p>
      </div>
      {linkHref ? (
        <Link
          href={linkHref}
          className="mt-auto inline-flex w-fit items-center gap-1 rounded-full text-[13px] font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary-foreground/60"
        >
          {linkLabel}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      ) : null}
    </section>
  )
}
