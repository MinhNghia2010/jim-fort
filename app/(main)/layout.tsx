import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import { Dumbbell } from "lucide-react"

import { AppSidebar, type AppSidebarUser } from "@/components/AppSidebar"
import { NavigationHistoryTracker } from "@/components/NavigationHistoryTracker"
import { RedirectToast } from "@/components/RedirectToast"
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
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <AppSidebar user={sidebarUser} signOutAction={signOut} />
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <NavigationHistoryTracker />
          <Suspense fallback={null}>
            <RedirectToast />
          </Suspense>
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/75 sm:px-6 xl:px-10">
            <SidebarTrigger
              size="icon"
              className="-ml-1 text-muted-foreground hover:text-foreground"
            />
            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-border md:block"
            />
            <Link
              href="/overview"
              className="flex items-center gap-2 rounded-md md:hidden"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-brand text-brand-foreground">
                <Dumbbell aria-hidden="true" className="size-4" />
              </span>
              <span className="font-heading text-lg font-bold tracking-wide uppercase">
                Jim Fort
              </span>
            </Link>
            <span className="ml-auto inline-flex items-center gap-2 rounded-full border bg-muted px-3 py-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase md:ml-0">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-brand"
              />
              {roleLabels[role]} workspace
            </span>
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
