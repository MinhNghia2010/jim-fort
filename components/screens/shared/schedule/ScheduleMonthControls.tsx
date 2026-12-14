"use client"

import { useLayoutEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { scheduleDayKey } from "@/lib/features/shared/schedule/utils"

const months = Array.from({ length: 12 }, (_, index) =>
  new Date(2000, index, 1).toLocaleString("en-US", { month: "long" })
)
const rowHeight = 44

function Wheel({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: string[]
  value: number
  onChange: (index: number) => void
}) {
  const list = useRef<HTMLDivElement>(null)
  const initial = useRef(value)
  // Commit a tap immediately, even if Done is pressed mid-scroll.
  const destination = useRef<number | null>(null)
  function interrupt() {
    destination.current = null
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = initial.current * rowHeight
  }, [])

  function select(index: number, animate = false) {
    const target = Math.max(0, Math.min(options.length - 1, index))
    const smooth =
      animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    destination.current = smooth ? target : null
    list.current?.scrollTo({
      top: target * rowHeight,
      behavior: smooth ? "smooth" : "instant",
    })
    onChange(target)
  }

  return (
    <div
      ref={list}
      role="spinbutton"
      aria-label={label}
      aria-valuemin={Number(options[0]) || 1}
      aria-valuemax={Number(options.at(-1)) || options.length}
      aria-valuenow={Number(options[value]) || value + 1}
      aria-valuetext={options[value]}
      tabIndex={0}
      className="h-[220px] snap-y snap-mandatory [scrollbar-width:none] overflow-y-auto overscroll-contain rounded-xl [mask-image:linear-gradient(transparent,black_35%,black_65%,transparent)] py-[88px] text-center text-lg tabular-nums outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
      onPointerDown={interrupt}
      onWheel={interrupt}
      onScroll={(event) => {
        if (destination.current !== null) {
          if (
            Math.abs(
              event.currentTarget.scrollTop - destination.current * rowHeight
            ) < 1
          )
            interrupt()
          return
        }
        const index = Math.round(event.currentTarget.scrollTop / rowHeight)
        if (index >= 0 && index < options.length) onChange(index)
      }}
      onKeyDown={(event) => {
        const keys: Record<string, number> = {
          ArrowUp: value - 1,
          ArrowDown: value + 1,
          PageUp: value - 5,
          PageDown: value + 5,
          Home: 0,
          End: options.length - 1,
        }
        if (keys[event.key] !== undefined) {
          event.preventDefault()
          select(keys[event.key])
        }
      }}
    >
      {options.map((option, index) => (
        <div
          key={option}
          aria-hidden="true"
          onClick={() => select(index, true)}
          className="flex h-[44px] cursor-pointer snap-center items-center justify-center"
        >
          <span
            className={`schedule-wheel-label ${index === value ? "font-semibold" : "text-muted-foreground"}`}
          >
            {option}
          </span>
        </div>
      ))}
    </div>
  )
}

function MonthPicker({
  month,
  choose,
}: {
  month: string
  choose: (target: string) => void
}) {
  const [year, number] = month.split("-").map(Number)
  const [monthIndex, setMonthIndex] = useState(number - 1)
  const firstYear = Math.max(1000, year - 100)
  const years = Array.from(
    { length: Math.min(9999, year + 100) - firstYear + 1 },
    (_, i) => String(firstYear + i)
  )
  const [yearIndex, setYearIndex] = useState(year - firstYear)

  return (
    <>
      <div className="relative grid grid-cols-[3fr_2fr]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-[44px] -translate-y-1/2 rounded-xl bg-foreground/[0.07]"
        />
        <Wheel
          label="Month"
          options={months}
          value={monthIndex}
          onChange={setMonthIndex}
        />
        <Wheel
          label="Year"
          options={years}
          value={yearIndex}
          onChange={setYearIndex}
        />
      </div>
      <div className="flex items-center justify-between border-t pt-2">
        <Button
          variant="ghost"
          onClick={() => choose(scheduleDayKey(new Date()).slice(0, 7))}
        >
          Go to today
        </Button>
        <Button
          onClick={() =>
            choose(
              `${years[yearIndex]}-${String(monthIndex + 1).padStart(2, "0")}`
            )
          }
        >
          Done
        </Button>
      </div>
    </>
  )
}

export function ScheduleMonthControls({
  month,
  previous,
  next,
}: {
  month: string
  previous: string
  next: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  function choose(target: string) {
    setOpen(false)
    if (target === month) return
    startTransition(() => {
      router.push(`/schedule?month=${target}`, { scroll: false })
    })
  }

  return (
    <div className="flex items-center gap-2" aria-busy={pending}>
      <Button
        variant="outline"
        size="sm"
        aria-label="Previous month"
        disabled={pending}
        onClick={() => choose(previous)}
      >
        <ChevronLeft data-icon="inline-start" />
        <span className="hidden sm:inline">Previous</span>
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" disabled={pending}>
            This month
            {pending ? (
              <LoaderCircle className="motion-safe:animate-spin" />
            ) : (
              <ChevronDown className="group-aria-expanded/button:rotate-180 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-quart" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose month and year"
          collisionPadding={12}
          className="max-h-[var(--radix-popover-content-available-height)] w-[min(20rem,calc(100vw-24px))] overflow-y-auto motion-reduce:animate-none! data-open:duration-200"
        >
          <MonthPicker month={month} choose={choose} />
        </PopoverContent>
      </Popover>
      <Button
        variant="outline"
        size="sm"
        aria-label="Next month"
        disabled={pending}
        onClick={() => choose(next)}
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight data-icon="inline-end" />
      </Button>
    </div>
  )
}
