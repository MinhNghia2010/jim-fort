import { Suspense, type ReactNode } from "react"
import Link from "next/link"

import { AppSidebar, type AppSidebarUser } from "@/components/AppSidebar"
import { NavigationHistoryTracker } from "@/components/NavigationHistoryTracker"
import { RedirectToast } from "@/components/RedirectToast"
import { PtScheduleNotifications } from "@/components/screens/pt/schedule/PtScheduleNotifications"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { roleLabels } from "@/lib/nav-items"

import { signOut } from "./actions"

function getInitials(name: string, email: string) {
  const source = name.trim() || email
  const parts = source.split(/\s+/).filter(Boolean).slice(0, 2)

  if (!parts.length) {
    return "JF"
  }

  return parts
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export default async function MainLayout({
  children,
}: {
  children: ReactNode
}) {
  const user = await getAuthenticatedUser()
  const role = user.role
  const email = user.email
  const name = user.fullName

  const sidebarUser: AppSidebarUser = {
    name,
    email,
    role,
    username: user.username,
    initials: getInitials(name, email),
  }

  return (
    <TooltipProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <a
          href="#workspace-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-foreground focus:ring-2"
        >
          Skip to content
        </a>
        <AppSidebar user={sidebarUser} signOutAction={signOut} />
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <NavigationHistoryTracker />
          <Suspense fallback={null}>
            <RedirectToast />
          </Suspense>
          <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4 sm:px-6 xl:px-10">
            <SidebarTrigger size="icon" />
            <Link
              href="/overview"
              className="text-base font-semibold md:hidden"
            >
              Jim Fort
            </Link>
            <span className="ml-auto text-sm text-muted-foreground md:ml-0">
              {roleLabels[role]} workspace
            </span>
            {role === "pt" ? (
              <PtScheduleNotifications key={user.id} ptId={user.id} />
            ) : null}
          </header>
          <main
            id="workspace-content"
            tabIndex={-1}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto focus:outline-none"
          >
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
