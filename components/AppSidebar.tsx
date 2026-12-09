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
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  getNavItemsForRole,
  isNavItemActive,
  roleLabels,
  type Role,
} from "@/lib/nav-items"
import { cn } from "@/lib/utils"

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

/**
 * Active nav items get an orange rail on the left edge plus an orange icon,
 * so the current location is signalled by shape and colour, not colour alone.
 */
const navButtonClassName = cn(
  "relative h-10 gap-3 rounded-lg px-3 font-medium text-sidebar-foreground transition-colors duration-150",
  "[&_svg]:size-[18px] [&_svg]:text-sidebar-muted-foreground [&_svg]:transition-colors",
  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:[&_svg]:text-sidebar-accent-foreground",
  "data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-sidebar-accent-foreground data-[active=true]:[&_svg]:text-sidebar-primary",
  "before:absolute before:top-2 before:bottom-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-sidebar-primary before:opacity-0 before:transition-opacity data-[active=true]:before:opacity-100",
  "group-data-[collapsible=icon]:before:hidden"
)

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
    <Sidebar collapsible="icon" variant="sidebar" className="border-r-0">
      <SidebarHeader className="justify-center border-b border-sidebar-border md:h-16 md:py-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              tooltip="Jim Fort"
              className="hover:bg-transparent hover:text-sidebar-accent-foreground active:bg-transparent"
            >
              <Link href="/overview" onNavigate={closeMobileNavigation}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-sidebar-primary to-primary text-sidebar-primary-foreground shadow-md shadow-black/30">
                  <Dumbbell aria-hidden="true" className="size-5!" />
                </span>
                <span className="grid min-w-0 leading-none">
                  <span className="font-heading text-xl font-bold tracking-wide text-white uppercase">
                    Jim Fort
                  </span>
                  <span className="mt-1 truncate text-[0.7rem] font-semibold tracking-[0.16em] text-sidebar-muted-foreground uppercase">
                    Gym operations
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-3 pt-4">
          <SidebarGroupLabel className="mb-1 px-3 text-[0.7rem] font-semibold tracking-[0.16em] text-sidebar-muted-foreground uppercase">
            {roleLabels[user.role]} workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <nav aria-label="Workspace">
              <SidebarMenu className="gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = isNavItemActive(pathname, item)

                  return (
                    <SidebarMenuItem key={`${item.title}-${item.href}`}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                        className={navButtonClassName}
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

      <SidebarFooter className="gap-1 border-t border-sidebar-border px-3 py-3">
        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              isActive={profileActive}
              tooltip="Your profile"
              className="gap-3 rounded-lg px-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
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
                <Avatar aria-hidden="true" className="after:border-white/10">
                  <AvatarFallback className="bg-sidebar-primary/15 font-semibold text-sidebar-primary ring-0">
                    {user.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="grid min-w-0 text-left leading-tight">
                  <span className="truncate font-semibold text-white">
                    {user.name || user.email}
                  </span>
                  <span className="truncate text-xs text-sidebar-muted-foreground">
                    {roleLabels[user.role]} · View profile
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={signOutAction}>
              <SidebarMenuButton
                asChild
                tooltip="Sign out"
                className="h-10 gap-3 rounded-lg px-3 text-sidebar-muted-foreground hover:bg-red-500/10 hover:text-red-300 [&_svg]:size-[18px]"
              >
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
