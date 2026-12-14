"use client"

import { useLayoutEffect, useRef } from "react"

export function ChartSegment<T extends string>({
  label,
  options,
  value,
  onChange,
  compact = false,
  optionLabel,
  optionText,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (option: T) => void
  compact?: boolean
  optionLabel?: (option: T) => string
  optionText?: (option: T) => string
}) {
  const track = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const row = track.current
    const overlay = pill.current
    const active = row?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]'
    )
    if (!row || !overlay || !active) return

    function place(animate: boolean) {
      if (!row || !overlay || !active) return
      const left = active.offsetLeft
      const right = row.offsetWidth - left - active.offsetWidth
      const previous = parseFloat(overlay.style.getPropertyValue("--pill-l"))
      if (
        left === previous &&
        right === parseFloat(overlay.style.getPropertyValue("--pill-r"))
      )
        return
      const instant = !animate || !Number.isFinite(previous)
      overlay.toggleAttribute("data-instant", instant)
      overlay.dataset.dir = left > previous ? "right" : "left"
      overlay.style.setProperty("--pill-l", left + "px")
      overlay.style.setProperty("--pill-r", right + "px")
      row.setAttribute("data-pill-ready", "")
      if (instant) {
        void overlay.offsetWidth
        overlay.removeAttribute("data-instant")
      }
    }
    place(true)
    const viewport = row.parentElement
    if (viewport && viewport.scrollWidth > viewport.clientWidth) {
      const start = active.offsetLeft
      const end =
        start + active.offsetWidth + (viewport.scrollWidth - row.offsetWidth)
      const left = Math.min(
        start,
        Math.max(viewport.scrollLeft, end - viewport.clientWidth)
      )
      if (left !== viewport.scrollLeft) {
        viewport.scrollTo({
          left,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        })
      }
    }
    const observer = new ResizeObserver(() => place(false))
    observer.observe(row)
    observer.observe(active)
    return () => observer.disconnect()
  }, [value])

  return (
    <div
      role="group"
      aria-label={label}
      className="chart-segment"
      data-compact={compact}
    >
      <div ref={track} className="relative flex w-max">
        {options.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={option === value}
            aria-label={optionLabel?.(option)}
            onClick={() => onChange(option)}
          >
            {optionText?.(option) ?? option}
          </button>
        ))}
        <div
          aria-hidden="true"
          ref={pill}
          className="nav-pill pointer-events-none absolute inset-0 flex"
        >
          {options.map((option) => (
            <span key={option}>{optionText?.(option) ?? option}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
