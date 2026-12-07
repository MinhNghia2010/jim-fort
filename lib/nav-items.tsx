import type { LucideIcon } from "lucide-react"
import {
  BadgePercent,
  Building2,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  MessageCircle,
  Ticket,
  UserCog,
  Users,
  ReceiptText,
  FilePenLine,
} from "lucide-react"

import { roles } from "@/lib/routes"
import type { Role } from "@/lib/routes"

export type { Role } from "@/lib/routes"
export { isRole } from "@/lib/routes"

export type NavContext = {
  facilityName?: string
}

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  roles: Role[]
}

type NavItemConfig = Omit<NavItem, "href"> & {
  href: string | ((ctx: NavContext) => string)
}

export const roleLabels: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  pt: "Trainer",
  member: "Member",
}

const allRoles: Role[] = [...roles]

function getFacilityHref(ctx: NavContext) {
  const facilityName = ctx.facilityName?.trim()

  if (!facilityName) {
    return "/facility"
  }

  return `/facility/${encodeURIComponent(facilityName)}`
}

export const navItemConfigs: NavItemConfig[] = [
  {
    title: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
    roles: allRoles,
  },
  {
    title: "Revenue",
    href: "/revenue",
    icon: CircleDollarSign,
    roles: ["owner"],
  },
  {
    title: "Members",
    href: "/members",
    icon: Users,
    roles: ["owner", "manager"],
  },
  {
    title: "My clients",
    href: "/members",
    icon: Users,
    roles: ["pt"],
  },
  {
    title: "Staff",
    href: "/staffs",
    icon: UserCog,
    roles: ["owner", "manager"],
  },
  {
    title: "Schedule",
    href: "/schedule",
    icon: CalendarDays,
    roles: ["pt", "member"],
  },
  {
    title: "Memberships",
    href: "/memberships",
    icon: CreditCard,
    roles: ["owner", "manager"],
  },
  {
    title: "Vouchers",
    href: "/vouchers",
    icon: Ticket,
    roles: ["owner", "manager"],
  },
  {
    title: "Subscriptions",
    href: "/subscriptions",
    icon: ClipboardList,
    roles: ["manager", "member"],
  },
  {
    title: "Membership plans",
    href: "/memberships",
    icon: BadgePercent,
    roles: ["member"],
  },
  {
    title: "Requests",
    href: "/request",
    icon: FilePenLine,
    roles: ["manager", "pt"],
  },
  {
    title: "Facility",
    href: getFacilityHref,
    icon: Building2,
    roles: ["owner", "manager"],
  },
  {
    title: "Payments",
    href: "/payments",
    icon: ReceiptText,
    roles: ["member"],
  },
  {
    title: "Trainers",
    href: "/trainers",
    icon: Dumbbell,
    roles: ["member"],
  },
  {
    title: "Feedback",
    href: "/feedback",
    icon: MessageCircle,
    roles: ["owner", "manager", "member"],
  },
]

export function getNavItemsForRole(
  role: Role,
  ctx: NavContext = {}
): NavItem[] {
  return navItemConfigs
    .filter((item) => item.roles.includes(role))
    .map((item) => ({
      ...item,
      href: typeof item.href === "function" ? item.href(ctx) : item.href,
    }))
}

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}
