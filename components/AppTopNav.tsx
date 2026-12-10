"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, type ReactNode } from "react"

import { AppBrand } from "@/components/brand/AppBrand"
import {
  getNavItemsForRole,
  isNavItemActive,
  roleLabels,
  type Role,
} from "@/lib/nav-items"
import { cn } from "@/lib/utils"

export type AppUser = {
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

export function AppTopNav({ user, actions }: AppTopNavProps) {
  const pathname = usePathname()
  const trackRef = useRef<HTMLDivElement>(null)
  const navItems = getNavItemsForRole(user.role, {
    facilityName: user.facilityName,
  })
  const profileHref = `/profile/${user.username}`
  const profileActive =
    pathname === profileHref || pathname.startsWith(`${profileHref}/`)

  // Keep the active tab visible when the track scrolls horizontally.
  useEffect(() => {
    const active =
      trackRef.current?.querySelector<HTMLElement>("[data-active=true]")
    active?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [pathname])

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
        <div
          ref={trackRef}
          className="no-scrollbar flex w-max max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-card/75 p-1 shadow-card backdrop-blur-md xl:mx-auto"
        >
          {navItems.map((item) => {
            const isActive = isNavItemActive(pathname, item)

            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive}
                aria-current={
                  pathname === item.href
                    ? "page"
                    : isActive
                      ? "location"
                      : undefined
                }
                className={cn(
                  "shrink-0 rounded-full px-4 py-2.5 text-[13.5px] leading-none font-semibold whitespace-nowrap text-foreground transition-colors duration-200 outline-none hover:bg-foreground/[0.06] focus-visible:ring-3 focus-visible:ring-ring/40",
                  isActive &&
                    "bg-primary text-primary-foreground hover:bg-primary"
                )}
              >
                {item.title}
              </Link>
            )
          })}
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
