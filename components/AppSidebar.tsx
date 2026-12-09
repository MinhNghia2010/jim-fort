"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Dumbbell, LogOut } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import { getNavItemsForRole, isNavItemActive, type Role } from "@/lib/nav-items"

export type AppSidebarUser = {
  name: string
  email: string
  facilityName?: string
  initials: string
  role: Role
  username: string
}

interface AppSidebarProps {
  user: AppSidebarUser
  signOutAction: () => Promise<void>
}

export function AppSidebar({ user, signOutAction }: AppSidebarProps) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()
  const profileHref = `/profile/${user.username}`
  const profileActive =
    pathname === profileHref || pathname.startsWith(`${profileHref}/`)
  const navItems = getNavItemsForRole(user.role, {
    facilityName: user.facilityName,
  })

  function closeMobileNavigation() {
    if (isMobile) setOpenMobile(false)
  }

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="justify-center border-b md:h-14 md:py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Jim Fort">
              <Link href="/overview" onNavigate={closeMobileNavigation}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                  <Dumbbell aria-hidden="true" />
                </span>
                <span className="text-base font-semibold">Jim Fort</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pt-3">
          <SidebarGroupContent>
            <nav aria-label="Workspace">
              <SidebarMenu>
                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = isNavItemActive(pathname, item)

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                        className="h-10"
                      >
                        <Link
                          href={item.href}
                          onNavigate={closeMobileNavigation}
                          aria-current={
                            pathname === item.href
                              ? "page"
                              : isActive
                                ? "location"
                                : undefined
                          }
                        >
                          <Icon aria-hidden="true" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              isActive={profileActive}
              tooltip="Your profile"
            >
              <Link
                href={profileHref}
                onNavigate={closeMobileNavigation}
                aria-current={
                  pathname === profileHref
                    ? "page"
                    : profileActive
                      ? "location"
                      : undefined
                }
              >
                <Avatar aria-hidden="true">
                  <AvatarFallback>{user.initials}</AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 text-left leading-tight">
                  <span className="truncate font-medium">
                    {user.name || user.email}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    Your profile
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={signOutAction}>
              <SidebarMenuButton asChild tooltip="Sign out" className="h-10">
                <button type="submit">
                  <LogOut aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
