"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react"

import { useWorkspace } from "@/components/WorkspaceContext"
import {
  getNavSectionsForRole,
  getSubTabTitle,
  type NavSection,
} from "@/lib/nav-items"

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/**
 * Second row of tabs for pages that share a top-bar tab, e.g. Members and
 * Staff under People. Shown on the pages themselves, not on their details.
 */
export function SectionTabs() {
  const workspace = useWorkspace()
  const pathname = usePathname()

  if (!workspace) return null

  const section = getNavSectionsForRole(workspace.role, {
    facilityName: workspace.facilityName,
  }).find(
    (candidate) =>
      candidate.items.length > 1 &&
      candidate.items.some((item) => item.href === pathname)
  )

  return section ? (
    <SectionTabsBar key={section.key} section={section} pathname={pathname} />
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
  // The tab just clicked lights up at once, while the next page loads.
  const [pending, setPending] = useState<{ from: string; href: string }>()
  const activeHref = pending?.from === pathname ? pending.href : pathname

  useLayoutEffect(() => {
    const track = trackRef.current
    const pill = pillRef.current
    const tab = track?.querySelector<HTMLElement>(
      `[data-href="${CSS.escape(activeHref)}"]`
    )
    if (!pill || !tab) return

    const instant = !placed.current
    if (instant) pill.setAttribute("data-instant", "")

    pill.style.setProperty("--x", `${tab.offsetLeft}px`)
    pill.style.setProperty("--w", `${tab.offsetWidth}px`)
    pill.style.opacity = "1"
    placed.current = true

    if (instant) {
      void pill.offsetWidth
      pill.removeAttribute("data-instant")
    }
  }, [activeHref])

  return (
    <nav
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
              data-href={item.href}
              data-active={item.href === activeHref}
              aria-current={isCurrent ? "page" : undefined}
              onClick={(event) => {
                if (isPlainClick(event) && !isCurrent) {
                  setPending({ from: pathname, href: item.href })
                }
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
