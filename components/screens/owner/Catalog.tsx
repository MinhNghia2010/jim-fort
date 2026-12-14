"use client"
import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react"
import { Search } from "lucide-react"
import { ChartSegment } from "@/components/ChartSegment"
import { NativeSelect } from "@/components/ui/native-select"
import { Input } from "@/components/ui/input"

export function CatalogGrid({ children }: { children: ReactNode }) {
  return (
    <div
      className="catalog-grid"
      style={{
        display: "grid",
        width: "100%",
        minWidth: 0,
        gap: "1rem",
        gridTemplateColumns: "repeat(auto-fill, minmax(min(232px, 100%), 1fr))",
      }}
    >
      {children}
    </div>
  )
}
export function ActiveCount({
  count,
  label = "active",
}: {
  count: number
  label?: string
}) {
  return (
    <span className="flex min-w-24 items-center justify-center gap-2 rounded-full bg-card px-4 py-2 text-xs font-semibold tabular-nums">
      <span className="size-1.5 rounded-full bg-foreground" />
      {count} {label}
    </span>
  )
}
export const catalogTileClass =
  "plan-tile flex min-w-0 flex-col gap-3 rounded-card border bg-[var(--glass-2)] p-5 text-left text-xs text-muted-foreground transition-[background-color,box-shadow] hover:bg-card hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ring"
type View = "Grid" | "Table"

// Replay only the result list, including rows React reuses after filtering.
export function useCatalogMotion(
  view: View,
  filters: readonly (string | number)[]
) {
  const root = useRef<HTMLElement>(null)
  const previous = useRef<{ view: View; criteria: string } | null>(null)
  const criteria = JSON.stringify(filters)

  useLayoutEffect(() => {
    const section = root.current
    if (!section) return
    const last = previous.current
    const switching = last !== null && last.view !== view
    const filtering = last !== null && !switching && last.criteria !== criteria
    previous.current = { view, criteria }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (media.matches) return

    const animations: Animation[] = []
    function reveal(
      element: Element,
      y: number,
      duration: number,
      delay: number,
      scale = 1
    ) {
      animations.push(
        element.animate(
          [
            { opacity: 0, transform: `translateY(${y}px) scale(${scale})` },
            { opacity: 1, transform: "none" },
          ],
          {
            duration,
            delay,
            fill: "backwards",
            easing:
              scale === 1
                ? "cubic-bezier(.25,1,.5,1)"
                : "cubic-bezier(.22,1,.36,1)",
          }
        )
      )
    }

    const table = section.querySelector(':scope > [data-slot="card"]')
    if (table && !filtering) reveal(table, 26, 880, switching ? 60 : 300, 0.982)
    section
      .querySelectorAll(".plan-tile, tbody tr, [data-slot=empty]")
      .forEach((item, i) => {
        if (filtering) reveal(item, 8, 460, 25 * i)
        else if (view === "Grid")
          reveal(
            item,
            switching ? 16 : 30,
            900,
            switching ? 90 + i * 35 : 280 + i * 50,
            0.982
          )
        else
          reveal(
            item,
            switching ? 8 : 10,
            550,
            switching ? 140 + i * 25 : 460 + i * 35
          )
      })
    const cancel = () => animations.forEach((animation) => animation.cancel())
    media.addEventListener("change", cancel)
    return () => {
      media.removeEventListener("change", cancel)
      cancel()
    }
  }, [view, criteria])
  return root
}

const catalogViewKey = "jim-fort:catalog-view"

function readView(legacyKey: string): View {
  try {
    const saved =
      localStorage.getItem(catalogViewKey) ?? localStorage.getItem(legacyKey)
    return saved === "Table" ? "Table" : "Grid"
  } catch {
    return "Grid"
  }
}

function subscribeView(refresh: () => void) {
  window.addEventListener("storage", refresh)
  return () => window.removeEventListener("storage", refresh)
}

export function useCatalogView(noun: "plan" | "voucher") {
  const legacyKey = "jim-fort:" + noun + "-view"
  const savedView = useSyncExternalStore(
    subscribeView,
    () => readView(legacyKey),
    () => "Grid" as const
  )
  const [selectedView, setView] = useState<"Grid" | "Table">()
  const view = selectedView ?? savedView

  const changeView: (next: View) => void = (next) => {
    setView(next)
    try {
      localStorage.setItem(catalogViewKey, next)
    } catch {
      // The switch still works when storage is disabled.
    }
  }
  return [view, changeView] as const
}
export function CatalogToolbar<T extends string>({
  noun,
  placeholder,
  search,
  onSearch,
  resultCount,
  sort,
  sortLabels,
  onSort,
  view,
  onView,
  children,
}: {
  noun: "plan" | "voucher"
  placeholder: string
  search: string
  onSearch: (value: string) => void
  resultCount: number
  sort: T
  sortLabels: Record<T, string>
  onSort: (value: T) => void
  view: View
  onView: (value: View) => void
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <label className="relative w-full sm:max-w-[340px] sm:flex-[1_1_200px]">
        <Search
          aria-hidden="true"
          className="absolute top-3 left-3.5 size-4 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={`Search ${noun}s`}
          placeholder={placeholder}
          value={search}
          onChange={(e) => {
            onSearch(e.target.value)
          }}
          className="h-10 rounded-full bg-[var(--glass-2)] pl-9 text-[13px]"
        />
      </label>
      <span
        aria-live="polite"
        className="sr-only mr-auto text-xs text-muted-foreground sm:not-sr-only sm:mr-auto"
      >
        {resultCount} {noun}
        {resultCount === 1 ? "" : "s"}
      </span>
      <NativeSelect
        aria-label={`Sort ${noun}s`}
        value={sort}
        onChange={(e) => onSort(e.target.value as T)}
        className="min-w-0 flex-1 sm:w-44 sm:flex-none [&_select]:rounded-[14px] [&_select]:text-[13px]"
      >
        {Object.keys(sortLabels).map((key) => (
          <option value={key} key={key}>
            {sortLabels[key as T]}
          </option>
        ))}
      </NativeSelect>
      <ChartSegment
        label={noun === "plan" ? "Plan view" : "Voucher view"}
        options={["Grid", "Table"] as const}
        value={view}
        onChange={onView}
      />
      {children}
    </div>
  )
}
