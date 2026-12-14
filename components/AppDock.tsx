"use client"

import Link from "@/components/WorkspaceLink"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { House, LogOut, MessageCircle, UserRound } from "lucide-react"

import { ThemeToggleButton } from "@/components/theme/ThemeToggleButton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  getFeedbackItemForRole,
  isNavItemActive,
  type Role,
} from "@/lib/nav-items"
import { cn } from "@/lib/utils"

interface AppDockProps {
  role: Role
  username: string
  signOutAction: () => Promise<void>
}

const dockButtonClass =
  "flex size-10 items-center justify-center rounded-full text-sidebar-foreground/70 transition-[color,background-color,scale] motion-safe:active:scale-90 outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground [&_svg]:size-[18px]"

function DockTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" className="max-md:hidden">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function AppDock({ role, username, signOutAction }: AppDockProps) {
  const pathname = usePathname()
  const profileHref = `/profile/${username}`
  const isHome = pathname === "/overview"
  const isProfile =
    pathname === profileHref || pathname.startsWith(`${profileHref}/`)
  const feedback = getFeedbackItemForRole(role)

  return (
    <aside
      aria-label="Quick actions"
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 md:top-1/2 md:bottom-auto md:left-5 md:-translate-x-0 md:-translate-y-1/2"
    >
      <div className="workspace-dock flex items-center gap-1 rounded-full bg-sidebar p-2 text-sidebar-foreground shadow-pop md:flex-col">
        <DockTip label="Overview">
          <Link
            href="/overview"
            data-active={isHome}
            aria-label="Overview"
            className={dockButtonClass}
          >
            <House aria-hidden="true" />
          </Link>
        </DockTip>
        <DockTip label="Your profile">
          <Link
            href={profileHref}
            data-active={isProfile}
            aria-label="Your profile"
            className={dockButtonClass}
          >
            <UserRound aria-hidden="true" />
          </Link>
        </DockTip>
        {feedback ? (
          <DockTip label={feedback.title}>
            <Link
              href={feedback.href}
              data-active={isNavItemActive(pathname, feedback)}
              aria-label={feedback.title}
              aria-current={pathname === feedback.href ? "page" : undefined}
              className={dockButtonClass}
            >
              <MessageCircle aria-hidden="true" />
            </Link>
          </DockTip>
        ) : null}
        <span
          aria-hidden="true"
          className="mx-1 h-5 w-px bg-sidebar-border md:mx-0 md:my-1 md:h-px md:w-5"
        />
        <DockTip label="Light / dark">
          <ThemeToggleButton className={dockButtonClass} />
        </DockTip>
        <form action={signOutAction} className="contents">
          <DockTip label="Sign out">
            <button
              type="submit"
              aria-label="Sign out"
              className={cn(dockButtonClass)}
            >
              <LogOut aria-hidden="true" />
            </button>
          </DockTip>
        </form>
      </div>
    </aside>
  )
}
