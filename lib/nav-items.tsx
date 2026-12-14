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
  MessagesSquare,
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
  facilityId?: string
}

export type NavItemId =
  | "overview"
  | "revenue"
  | "members"
  | "clients"
  | "staff"
  | "workouts"
  | "schedule"
  | "memberships"
  | "vouchers"
  | "subscriptions"
  | "plans"
  | "requests"
  | "facility"
  | "payments"
  | "trainers"
  | "messages"
  | "feedback"

export type NavItem = {
  id: NavItemId
  title: string
  href: string
  icon: LucideIcon
  roles: Role[]
  /** Other path prefixes that belong to this page, e.g. detail routes. */
  matches?: string[]
}

type NavItemConfig = Omit<NavItem, "href"> & {
  href: string | ((ctx: NavContext) => string)
}

/** One tab in the top bar. Sections with several items get sub-tabs. */
export type NavSection = {
  key: string
  title: string
  href: string
  items: NavItem[]
}

type SectionLayout = {
  key: string
  title?: string
  items: NavItemId[]
}

export const roleLabels: Record<Role, string> = {
  owner: "Owner",
  manager: "Manager",
  pt: "Trainer",
  member: "Member",
}

const allRoles: Role[] = [...roles]

function getFacilityHref(ctx: NavContext) {
  const facilityId = ctx.facilityId?.trim()

  if (!facilityId) {
    return "/facility"
  }

  return `/facility/${encodeURIComponent(facilityId)}`
}

export const navItemConfigs: NavItemConfig[] = [
  {
    id: "overview",
    title: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
    roles: allRoles,
  },
  {
    id: "revenue",
    title: "Revenue",
    href: "/revenue",
    icon: CircleDollarSign,
    roles: ["owner"],
  },
  {
    id: "members",
    title: "Members",
    href: "/members",
    icon: Users,
    roles: ["owner", "manager"],
  },
  {
    id: "clients",
    title: "My clients",
    href: "/members",
    icon: Users,
    roles: ["pt"],
  },
  {
    id: "staff",
    title: "Staff",
    href: "/staffs",
    icon: UserCog,
    roles: ["owner", "manager"],
  },
  {
    id: "workouts",
    title: "AI Workouts",
    href: "/workouts",
    icon: Dumbbell,
    roles: ["member"],
  },
  {
    id: "schedule",
    title: "Schedule",
    href: "/schedule",
    icon: CalendarDays,
    roles: ["pt", "member"],
  },
  {
    id: "memberships",
    title: "Memberships",
    href: "/memberships",
    icon: CreditCard,
    roles: ["owner", "manager"],
  },
  {
    id: "vouchers",
    title: "Vouchers",
    href: "/vouchers",
    icon: Ticket,
    roles: ["owner", "manager"],
    matches: ["/voucher"],
  },
  {
    id: "subscriptions",
    title: "Subscriptions",
    href: "/subscriptions",
    icon: ClipboardList,
    roles: ["manager", "member"],
  },
  {
    id: "plans",
    title: "Membership plans",
    href: "/memberships",
    icon: BadgePercent,
    roles: ["member"],
  },
  {
    id: "requests",
    title: "Requests",
    href: "/request",
    icon: FilePenLine,
    roles: ["manager", "pt"],
  },
  {
    id: "facility",
    title: "Facility",
    href: getFacilityHref,
    icon: Building2,
    roles: ["owner", "manager"],
    matches: ["/facility"],
  },
  {
    id: "payments",
    title: "Payments",
    href: "/payments",
    icon: ReceiptText,
    roles: ["member"],
  },
  {
    id: "trainers",
    title: "Trainers",
    href: "/trainers",
    icon: Dumbbell,
    roles: ["member"],
  },
  {
    id: "messages",
    title: "Messages",
    href: "/messages",
    icon: MessagesSquare,
    roles: ["pt", "member"],
  },
  {
    id: "feedback",
    title: "Feedback",
    href: "/feedback",
    icon: MessageCircle,
    roles: ["owner", "manager", "member"],
  },
]

/**
 * How each role's pages are grouped in the top bar. Related pages share a
 * tab and switch with sub-tabs. Feedback lives in the side dock instead.
 */
const sectionLayouts: Record<Role, SectionLayout[]> = {
  owner: [
    { key: "overview", items: ["overview"] },
    { key: "revenue", items: ["revenue"] },
    { key: "people", title: "People", items: ["members", "staff"] },
    { key: "plans", title: "Plans", items: ["memberships", "vouchers"] },
    { key: "facility", items: ["facility"] },
  ],
  manager: [
    { key: "overview", items: ["overview"] },
    { key: "people", title: "People", items: ["members", "staff"] },
    {
      key: "sales",
      title: "Sales",
      items: ["subscriptions", "memberships", "vouchers"],
    },
    { key: "requests", items: ["requests"] },
    { key: "facility", items: ["facility"] },
  ],
  pt: [
    { key: "overview", items: ["overview"] },
    { key: "clients", title: "Clients", items: ["clients"] },
    { key: "schedule", items: ["schedule", "requests"] },
    { key: "messages", items: ["messages"] },
  ],
  member: [
    { key: "overview", items: ["overview"] },
    { key: "schedule", items: ["schedule", "workouts"] },
    {
      key: "membership",
      title: "Membership",
      items: ["subscriptions", "plans", "payments"],
    },
    { key: "trainers", items: ["trainers"] },
    { key: "messages", items: ["messages"] },
  ],
}

/** Shorter labels for sub-tabs, where the section title gives context. */
const subTabTitles: Partial<Record<NavItemId, string>> = {
  plans: "Plans",
}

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

export function getNavSectionsForRole(
  role: Role,
  ctx: NavContext = {}
): NavSection[] {
  const items = new Map(
    getNavItemsForRole(role, ctx).map((item) => [item.id, item])
  )

  return sectionLayouts[role].flatMap((layout) => {
    const sectionItems = layout.items.flatMap((id) => {
      const item = items.get(id)
      return item ? [item] : []
    })
    const first = sectionItems[0]

    if (!first) return []

    return [
      {
        key: layout.key,
        title: layout.title ?? first.title,
        href: first.href,
        items: sectionItems,
      },
    ]
  })
}

export function getSubTabTitle(item: NavItem) {
  return subTabTitles[item.id] ?? item.title
}

function matchesPath(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.matches ?? [])].some((path) =>
    matchesPath(pathname, path)
  )
}

export function isNavSectionActive(
  pathname: string,
  section: NavSection
): boolean {
  return section.items.some((item) => isNavItemActive(pathname, item))
}

/** Feedback is reached from the side dock rather than the top bar. */
export function getFeedbackItemForRole(role: Role): NavItem | undefined {
  return getNavItemsForRole(role).find((item) => item.id === "feedback")
}
