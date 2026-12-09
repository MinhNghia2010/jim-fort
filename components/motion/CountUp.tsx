"use client"

import { useEffect, useLayoutEffect, useRef } from "react"

import { useInView } from "@/hooks/use-in-view"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"

interface CountUpProps {
  value: string | number
  durationMs?: number
  className?: string
}

type ParsedValue = {
  prefix: string
  target: number
  suffix: string
  decimals: number
  grouped: boolean
}

const numberPattern = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/

function parseValue(text: string): ParsedValue | null {
  const match = text.match(numberPattern)

  if (!match) return null

  const [, prefix, digits, suffix] = match
  const target = Number(digits.replaceAll(",", ""))

  if (!Number.isFinite(target)) return null

  return {
    prefix,
    target,
    suffix,
    decimals: digits.includes(".") ? digits.split(".")[1].length : 0,
    grouped: digits.includes(","),
  }
}

function formatValue(parsed: ParsedValue, current: number) {
  const number = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: parsed.decimals,
    maximumFractionDigits: parsed.decimals,
    useGrouping: parsed.grouped,
  }).format(current)

  return `${parsed.prefix}${number}${parsed.suffix}`
}

/** Update React's own text node so later renders stay in sync. */
function setText(node: HTMLElement, value: string) {
  if (node.firstChild) node.firstChild.nodeValue = value
  else node.textContent = value
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect

/**
 * Counts a KPI up from zero the first time it scrolls into view.
 * Screen readers always get the final value; the animated text is hidden.
 */
export function CountUp({ value, durationMs = 900, className }: CountUpProps) {
  const text = typeof value === "number" ? value.toLocaleString("en-US") : value
  const parsed = parseValue(text)
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const inView = useInView(wrapperRef, "0px")
  const reducedMotion = usePrefersReducedMotion()
  const canAnimate = parsed !== null && parsed.target > 0 && !reducedMotion

  // Start from zero before the first paint so numbers don't flash.
  useIsomorphicLayoutEffect(() => {
    if (canAnimate && !inView && textRef.current && parsed) {
      setText(textRef.current, formatValue(parsed, 0))
    }
  }, [canAnimate, text])

  useEffect(() => {
    const node = textRef.current

    if (!node) return

    if (!canAnimate || !parsed) {
      setText(node, text)
      return
    }

    if (!inView) return

    let frame = 0
    const startedAt = performance.now()

    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / durationMs, 1)
      const eased = 1 - Math.pow(1 - progress, 3)

      setText(
        node,
        progress >= 1 ? text : formatValue(parsed, parsed.target * eased)
      )

      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, canAnimate, text, durationMs])

  return (
    <span ref={wrapperRef} className={className}>
      <span ref={textRef} aria-hidden="true">
        {text}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  )
}
