"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react"

import { AppBrand } from "@/components/brand/AppBrand"
import { useUnreadMessageCount } from "@/components/messages/useUnreadMessageCount"
import {
  getNavSectionsForRole,
  isNavSectionActive,
  roleLabels,
  type NavSection,
  type Role,
} from "@/lib/nav-items"
import { cn } from "@/lib/utils"

export type AppUser = {
  id: string
  name: string
  email: string
  facilityName?: string
  initials: string
  role: Role
  username: string
}

interface AppTopNavProps {
  user: AppUser
  /** Extra controls shown next to the avatar, e.g. notifications. */
  actions?: ReactNode
}

const tabClassName =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-[13.5px] leading-none font-semibold whitespace-nowrap"

const countClassName =
  "-my-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums"

function formatCount(count: number) {
  return count > 99 ? "99+" : String(count)
}

/** Unread count shown beside a tab label, e.g. Messages. */
function sectionCount(section: NavSection, unreadMessages: number) {
  return section.key === "messages" && unreadMessages > 0 ? unreadMessages : 0
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

export function AppTopNav({ user, actions }: AppTopNavProps) {
  const pathname = usePathname()
  const trackRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const pillEdges = useRef<{ left: number; right: number } | null>(null)
  const activeKeyRef = useRef<string | undefined>(undefined)
  // The tab the user just clicked. It lights up at once, before the server
  // has answered, and stops counting as soon as the route changes.
  const [pending, setPending] = useState<{ from: string; key: string }>()
  const sections = getNavSectionsForRole(user.role, {
    facilityName: user.facilityName,
  })
  const unreadMessages = useUnreadMessageCount(user.id, user.role)
  const profileHref = `/profile/${user.username}`
  const profileActive =
    pathname === profileHref || pathname.startsWith(`${profileHref}/`)
  const pendingKey = pending?.from === pathname ? pending.key : undefined
  const activeKey = pendingKey
    ? pendingKey
    : sections.find((section) => isNavSectionActive(pathname, section))?.key

  // Move the pill to the active tab. Edges are written straight to CSS
  // variables, so the slide costs no React render.
  const placePill = (animate: boolean) => {
    const track = trackRef.current
    const pill = pillRef.current
    if (!track || !pill) return

    const key = activeKeyRef.current
    const tab = key
      ? track.querySelector<HTMLElement>(`[data-tab="${CSS.escape(key)}"]`)
      : null

    if (!tab) {
      pill.style.opacity = "0"
      pillEdges.current = null
      return
    }

    const left = tab.offsetLeft
    const right = track.offsetWidth - (tab.offsetLeft + tab.offsetWidth)
    const previous = pillEdges.current
    const instant = !animate || !previous

    if (instant) {
      pill.setAttribute("data-instant", "")
    } else {
      pill.dataset.dir = left > previous.left ? "right" : "left"
    }

    pill.style.setProperty("--pill-l", `${left}px`)
    pill.style.setProperty("--pill-r", `${right}px`)
    pill.style.opacity = "1"
    pillEdges.current = { left, right }
    track.setAttribute("data-pill-ready", "")

    if (instant) {
      // Commit the jump before later moves animate again.
      void pill.offsetWidth
      pill.removeAttribute("data-instant")
    }
  }

  useLayoutEffect(() => {
    activeKeyRef.current = activeKey
    placePill(true)
  })

  // Re-measure without animation when the track changes size (fonts
  // loading, window resizing).
  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    let first = true
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false
        return
      }
      placePill(false)
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  // Keep the active tab in view when the track scrolls sideways (mobile).
  // Only the track scrolls; the page itself never moves.
  const hasScrolled = useRef(false)
  useEffect(() => {
    const track = trackRef.current
    const scroller = track?.parentElement
    const tab = activeKey
      ? track?.querySelector<HTMLElement>(
          `[data-tab="${CSS.escape(activeKey)}"]`
        )
      : null
    if (!scroller || !tab || scroller.scrollWidth <= scroller.clientWidth) {
      return
    }

    const left = tab.offsetLeft - (scroller.clientWidth - tab.offsetWidth) / 2
    scroller.scrollTo({
      left: Math.max(0, left),
      behavior: hasScrolled.current ? "smooth" : "instant",
    })
    hasScrolled.current = true
  }, [activeKey])

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-4 pb-2 md:pt-6 xl:flex-nowrap">
      <Link
        href="/overview"
        className="min-w-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <AppBrand subtitle={`${roleLabels[user.role]} workspace`} />
      </Link>

      <nav
        aria-label="Workspace"
        className="order-last -mx-4 w-[calc(100%+2rem)] min-w-0 px-4 sm:mx-0 sm:w-full sm:px-0 xl:order-none xl:mx-auto xl:w-auto"
      >
        <div className="no-scrollbar w-max max-w-full overflow-x-auto rounded-full bg-card p-1 shadow-card xl:mx-auto">
          <div
            ref={trackRef}
            className="nav-track relative flex w-max items-center gap-0.5"
          >
            {sections.map((section) => {
              const isActive = isNavSectionActive(pathname, section)
              const count = sectionCount(section, unreadMessages)

              return (
                <Link
                  key={section.key}
                  href={section.href}
                  data-tab={section.key}
                  data-active={section.key === activeKey}
                  aria-current={
                    pathname === section.href
                      ? "page"
                      : isActive
                        ? "location"
                        : undefined
                  }
                  onClick={(event) => {
                    if (isPlainClick(event) && pathname !== section.href) {
                      setPending({ from: pathname, key: section.key })
                    }
                  }}
                  className={cn(
                    tabClassName,
                    "text-foreground transition-colors duration-200 outline-none hover:bg-foreground/[0.06] focus-visible:ring-3 focus-visible:ring-ring/40"
                  )}
                >
                  {section.title}
                  {count ? (
                    <>
                      <span
                        aria-hidden="true"
                        className={cn(countClassName, "bg-foreground/[0.07]")}
                      >
                        {formatCount(count)}
                      </span>
                      <span className="sr-only">, {count} unread</span>
                    </>
                  ) : null}
                </Link>
              )
            })}
            <div
              ref={pillRef}
              aria-hidden="true"
              className="nav-pill pointer-events-none absolute inset-0 flex items-center gap-0.5 rounded-full bg-primary text-primary-foreground opacity-0"
            >
              {sections.map((section) => {
                const count = sectionCount(section, unreadMessages)

                return (
                  <span key={section.key} className={tabClassName}>
                    {section.title}
                    {count ? (
                      <span
                        className={cn(
                          countClassName,
                          "bg-primary-foreground/20"
                        )}
                      >
                        {formatCount(count)}
                      </span>
                    ) : null}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-0">
        {actions}
        <Link
          href={profileHref}
          aria-label="Your profile"
          aria-current={profileActive ? "page" : undefined}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold shadow-card transition-shadow outline-none hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/40",
            profileActive && "bg-primary text-primary-foreground"
          )}
        >
          {user.initials}
        </Link>
      </div>
    </header>
  )
}
