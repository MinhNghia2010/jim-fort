import { Suspense, type ReactNode } from "react"

import { AppDock } from "@/components/AppDock"
import { AppTopNav, type AppUser } from "@/components/AppTopNav"
import { CommandPalette } from "@/components/CommandPalette"
import { NavigationHistoryTracker } from "@/components/NavigationHistoryTracker"
import { AppNotifications } from "@/components/notifications/AppNotifications"
import { RedirectToast } from "@/components/RedirectToast"
import { PtScheduleNotifications } from "@/components/screens/pt/schedule/PtScheduleNotifications"
import { TooltipProvider } from "@/components/ui/tooltip"
import { WorkspaceProvider } from "@/components/WorkspaceContext"
import { getAuthenticatedUser } from "@/lib/auth/current-user"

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
  editor,
}: {
  editor: ReactNode
  children: ReactNode
}) {
  const user = await getAuthenticatedUser()
  const appUser: AppUser = {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    username: user.username,
    initials: getInitials(user.fullName, user.email),
  }

  return (
    <TooltipProvider>
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2 focus:text-foreground focus:shadow-pop focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <div className="workspace-mesh" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="route-progress" aria-hidden="true" />
      <AppDock
        role={appUser.role}
        username={appUser.username}
        signOutAction={signOut}
      />
      <div className="mx-auto flex min-h-svh w-full max-w-[1680px] min-w-0 flex-col px-4 pb-28 sm:px-6 md:pr-7 md:pb-10 md:pl-[6.5rem]">
        <AppTopNav
          user={appUser}
          actions={
            <>
              <CommandPalette
                role={appUser.role}
                username={appUser.username}
                facilityId={appUser.facilityId}
              />
              {user.role === "pt" ? (
                <PtScheduleNotifications key={user.id} ptId={user.id} />
              ) : (
                <AppNotifications key={user.id} userId={user.id} />
              )}
            </>
          }
        />
        <NavigationHistoryTracker />
        <Suspense fallback={null}>
          <RedirectToast />
        </Suspense>
        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-w-0 flex-1 focus:outline-none"
        >
          <WorkspaceProvider
            role={appUser.role}
            facilityId={appUser.facilityId}
          >
            {children}
            {editor}
          </WorkspaceProvider>
        </main>
      </div>
    </TooltipProvider>
  )
}
