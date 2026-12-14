"use client"

import Link from "@/components/WorkspaceLink"
import { usePathname } from "next/navigation"
import {
  createContext,
  useContext,
  type ReactNode,
  startTransition,
  useLayoutEffect,
  useOptimistic,
  useRef,
} from "react"

import { useWorkspace } from "@/components/WorkspaceContext"
import {
  getNavSectionsForRole,
  getSubTabTitle,
  type NavSection,
} from "@/lib/nav-items"

type TabPosition = { section: string; x: number; width: number; scroll: number }
const LastPosition = createContext<{ current: TabPosition | null } | null>(null)

// The route boundary can swap the header mid-slide.
export function SectionTabsProvider({ children }: { children: ReactNode }) {
  const positionRef = useRef<TabPosition | null>(null)
  return <LastPosition value={positionRef}>{children}</LastPosition>
}

/**
 * Second row of tabs for pages that share a top-bar tab, e.g. Members and
 * Staff under People. Shown on the pages themselves, not on their details.
 */
export function SectionTabs({ retainedPath }: { retainedPath?: string }) {
  const workspace = useWorkspace()
  const pathname = usePathname()

  const positionRef = useContext(LastPosition)
  const sections = workspace
    ? getNavSectionsForRole(workspace.role, {
        facilityId: workspace.facilityId,
      })
    : []
  const section = sections.find(
    (candidate) =>
      candidate.items.length > 1 &&
      candidate.items.some((item) => item.href === (retainedPath ?? pathname))
  )

  useLayoutEffect(() => {
    if (!section && positionRef) positionRef.current = null
  }, [section, positionRef])

  const selected =
    section?.items.find((item) => item.href === pathname)?.href ??
    retainedPath ??
    pathname
  return section ? (
    <SectionTabsBar key={section.key} section={section} pathname={selected} />
  ) : null
}

function SectionTabsBar({
  section,
  pathname,
}: {
  section: NavSection
  pathname: string
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)
  const positionRef = useContext(LastPosition)
  // The tab just clicked lights up at once, while the next page loads.
  const [activeHref, setActiveHref] = useOptimistic(pathname)

  useLayoutEffect(() => {
    const track = trackRef.current
    const pill = pillRef.current
    const tab = track?.querySelector<HTMLElement>(
      `[data-href="${CSS.escape(activeHref)}"]`
    )
    const viewport = track?.parentElement
    if (!pill || !tab || !track || !viewport) return

    function move(x: number, width: number, instant: boolean) {
      if (!pill) return
      if (instant) pill.setAttribute("data-instant", "")
      pill.style.setProperty("--x", x + "px")
      pill.style.setProperty("--w", width + "px")
      pill.style.opacity = "1"
      if (instant) {
        void pill.offsetWidth
        pill.removeAttribute("data-instant")
      }
    }
    const previous = positionRef?.current
    if (!placed.current && previous?.section === section.key) {
      viewport.scrollLeft = previous.scroll
      move(previous.x, previous.width, true)
      placed.current = true
    }
    const align = (instant: boolean) => {
      move(tab.offsetLeft, tab.offsetWidth, instant)
      const left = tab.offsetLeft - 4
      const right = tab.offsetLeft + tab.offsetWidth + 4
      viewport.scrollLeft = Math.min(
        left,
        Math.max(viewport.scrollLeft, right - viewport.clientWidth)
      )
    }
    align(!placed.current)
    placed.current = true
    const observer = new ResizeObserver(() => align(false))
    observer.observe(track)
    observer.observe(tab)
    observer.observe(viewport)
    return () => {
      observer.disconnect()
      if (!positionRef || !track.offsetWidth) return
      const bounds = pill.getBoundingClientRect()
      positionRef.current = {
        section: section.key,
        x: bounds.left - track.getBoundingClientRect().left,
        width: bounds.width,
        scroll: viewport.scrollLeft,
      }
    }
  }, [activeHref, positionRef, section.key])

  return (
    <nav
      data-section-tabs={pathname}
      aria-label={`${section.title} pages`}
      className="no-scrollbar max-w-full overflow-x-auto rounded-full bg-card/65 shadow-card ring-1 ring-white/80 backdrop-blur-md ring-inset dark:bg-card/70 dark:ring-white/[0.06]"
    >
      <div ref={trackRef} className="relative flex w-max items-center p-1">
        <span
          ref={pillRef}
          aria-hidden="true"
          className="section-pill pointer-events-none absolute inset-y-1 left-0 rounded-full bg-card opacity-0 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_6px_16px_-10px_rgb(0_0_0/0.25)] dark:bg-foreground/[0.12]"
        />
        {section.items.map((item) => {
          const isCurrent = item.href === pathname

          return (
            <Link
              key={item.id}
              href={item.href}
              prefetch={false}
              data-href={item.href}
              data-active={item.href === activeHref}
              aria-current={isCurrent ? "page" : undefined}
              onNavigate={() => {
                startTransition(() => setActiveHref(item.href))
              }}
              className="relative rounded-full px-[15px] py-2 text-[13.5px] leading-none font-semibold whitespace-nowrap text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 data-[active=true]:text-foreground"
            >
              {getSubTabTitle(item)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
