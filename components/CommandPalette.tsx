"use client"

import { useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react"
import { Command as CommandPrimitive } from "cmdk"
import {
  BadgePercent,
  CirclePlus,
  CornerDownLeft,
  Dumbbell,
  MessageCircle,
  Moon,
  Search,
  Sun,
  Ticket,
  UserCog,
  UserRound,
  Users,
  Wrench,
} from "lucide-react"
import { useTheme } from "next-themes"

import {
  getCommandIndex,
  type CommandRecord,
  type CommandRecordGroup,
} from "@/app/(main)/command-actions"
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { getNavItemsForRole, type Role } from "@/lib/nav-items"

interface CommandPaletteProps {
  role: Role
  username: string
  facilityName?: string
}

type IndexState = "idle" | "loading" | "ready" | "error"

type IconComponent = ComponentType<{ className?: string }>

const groupIcons: Record<CommandRecordGroup, IconComponent> = {
  Members: Users,
  Staff: UserCog,
  Plans: BadgePercent,
  Vouchers: Ticket,
  Equipment: Wrench,
  Feedback: MessageCircle,
  Trainers: Dumbbell,
}

const groupOrder: CommandRecordGroup[] = [
  "Members",
  "Staff",
  "Trainers",
  "Plans",
  "Vouchers",
  "Equipment",
  "Feedback",
]

const createActions: Record<Role, Array<{ label: string; href: string }>> = {
  owner: [
    { label: "Add staff", href: "/staffs/add" },
    { label: "Create membership plan", href: "/memberships/create" },
    { label: "Create voucher", href: "/vouchers/create" },
  ],
  manager: [
    { label: "Add member", href: "/members/create" },
    { label: "Add staff", href: "/staffs/add" },
  ],
  pt: [],
  member: [],
}

/** Lower-case and strip accents so "nguyen" finds "Nguyễn". */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
}

/**
 * Every typed word has to appear somewhere in the item's keywords. Items whose
 * first keyword (the label) starts with the query rank first.
 */
function filterItems(_value: string, search: string, keywords?: string[]) {
  const haystack = normalize((keywords ?? []).join(" "))
  const label = normalize(keywords?.[0] ?? "")
  const terms = normalize(search).trim().split(/\s+/).filter(Boolean)

  if (!terms.length) return 1
  if (!terms.every((term) => haystack.includes(term))) return 0
  if (label.startsWith(terms.join(" "))) return 1
  if (label.split(/\s+/).some((word) => word.startsWith(terms[0]))) return 0.8

  return 0.5
}

function subscribePlatform() {
  return () => {}
}

function isApplePlatform() {
  return /Mac|iPhone|iPad/.test(navigator.platform)
}

export function CommandPalette({
  role,
  username,
  facilityName,
}: CommandPaletteProps) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [records, setRecords] = useState<CommandRecord[]>([])
  const [indexState, setIndexState] = useState<IndexState>("idle")
  const indexStateRef = useRef<IndexState>("idle")
  const isApple = useSyncExternalStore(
    subscribePlatform,
    isApplePlatform,
    () => false
  )
  const navItems = getNavItemsForRole(role, { facilityName })
  const hasQuery = query.trim().length > 0

  const loadIndex = useCallback(() => {
    if (
      indexStateRef.current === "loading" ||
      indexStateRef.current === "ready"
    ) {
      return
    }

    indexStateRef.current = "loading"
    setIndexState("loading")
    getCommandIndex().then(
      (nextRecords) => {
        indexStateRef.current = "ready"
        setRecords(nextRecords)
        setIndexState("ready")
      },
      () => {
        indexStateRef.current = "error"
        setIndexState("error")
      }
    )
  }, [])

  const openPalette = useCallback(() => {
    setOpen(true)
    loadIndex()
  }, [loadIndex])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() === "k" &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey
      ) {
        event.preventDefault()
        setOpen((current) => !current)
        loadIndex()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [loadIndex])

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) setQuery("")
  }

  function go(href: string) {
    handleOpenChange(false)
    router.push(href)
  }

  const recordsByGroup = groupOrder
    .map((group) => ({
      group,
      items: records.filter((record) => record.group === group),
    }))
    .filter(({ items }) => items.length)
  const isDark = resolvedTheme === "dark"

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        onPointerEnter={loadIndex}
        onFocus={loadIndex}
        aria-label="Search"
        aria-keyshortcuts="Control+K Meta+K"
        className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-card px-3 text-sm text-muted-foreground shadow-card transition-[box-shadow,color] duration-200 outline-none hover:text-foreground hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/40 2xl:pr-2 2xl:pl-3.5"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden 2xl:inline">Search</span>
        <Kbd className="hidden 2xl:inline-flex">
          {isApple ? "⌘K" : "Ctrl K"}
        </Kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Search"
        description="Jump to a page, person or record"
        className="top-[10vh] rounded-3xl! shadow-pop sm:top-[16vh] sm:max-w-xl"
      >
        <Command
          loop
          filter={filterItems}
          className="rounded-none! bg-transparent p-0"
        >
          <div className="flex items-center gap-3 border-b px-4">
            <Search
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <CommandPrimitive.Input
              value={query}
              onValueChange={setQuery}
              placeholder={
                role === "member"
                  ? "Search pages, plans, trainers…"
                  : "Search pages, members, staff…"
              }
              className="h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <Kbd className="hidden sm:inline-flex">Esc</Kbd>
          </div>

          <CommandList className="max-h-[min(60vh,26rem)] p-2">
            <CommandPrimitive.Empty className="px-3 py-10 text-center text-sm text-muted-foreground">
              {indexState === "loading"
                ? "Searching records…"
                : `No results for “${query.trim()}”.`}
            </CommandPrimitive.Empty>

            <CommandGroup heading="Pages">
              {navItems.map((item) => (
                <CommandItem
                  key={`page-${item.title}`}
                  value={`page:${item.title}`}
                  keywords={[item.title, "page"]}
                  onSelect={() => go(item.href)}
                  className="gap-3 rounded-xl! px-3 py-2.5"
                >
                  <item.icon className="text-muted-foreground" />
                  {item.title}
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandGroup heading="Actions">
              {createActions[role].map((action) => (
                <CommandItem
                  key={action.href}
                  value={`action:${action.href}`}
                  keywords={[action.label, "create new"]}
                  onSelect={() => go(action.href)}
                  className="gap-3 rounded-xl! px-3 py-2.5"
                >
                  <CirclePlus className="text-muted-foreground" />
                  {action.label}
                </CommandItem>
              ))}
              <CommandItem
                value="action:profile"
                keywords={["Your profile", "account me"]}
                onSelect={() => go(`/profile/${username}`)}
                className="gap-3 rounded-xl! px-3 py-2.5"
              >
                <UserRound className="text-muted-foreground" />
                Your profile
              </CommandItem>
              <CommandItem
                value="action:theme"
                keywords={[
                  isDark ? "Switch to light mode" : "Switch to dark mode",
                  "theme appearance",
                ]}
                onSelect={() => {
                  setTheme(isDark ? "light" : "dark")
                  handleOpenChange(false)
                }}
                className="gap-3 rounded-xl! px-3 py-2.5"
              >
                {isDark ? (
                  <Sun className="text-muted-foreground" />
                ) : (
                  <Moon className="text-muted-foreground" />
                )}
                {isDark ? "Switch to light mode" : "Switch to dark mode"}
              </CommandItem>
            </CommandGroup>

            {hasQuery
              ? recordsByGroup.map(({ group, items }) => {
                  const Icon = groupIcons[group]

                  return (
                    <CommandGroup key={group} heading={group}>
                      {items.map((record) => (
                        <CommandItem
                          key={record.id}
                          value={record.id}
                          keywords={[record.label, record.hint ?? "", group]}
                          onSelect={() => go(record.href)}
                          className="gap-3 rounded-xl! px-3 py-2.5"
                        >
                          <Icon className="text-muted-foreground" />
                          <span className="min-w-0 truncate">
                            {record.label}
                          </span>
                          {record.hint ? (
                            <span className="ml-auto max-w-[45%] shrink-0 truncate text-xs text-muted-foreground capitalize">
                              {record.hint}
                            </span>
                          ) : null}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )
                })
              : null}
          </CommandList>

          <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
            <span aria-live="polite">
              {indexState === "loading"
                ? "Loading records…"
                : indexState === "error"
                  ? "Records could not be loaded. Pages still work."
                  : hasQuery
                    ? null
                    : "Type a name to search records"}
            </span>
            <span className="hidden items-center gap-1.5 sm:flex">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              to move
              <Kbd className="ml-1.5">
                <CornerDownLeft className="size-3" aria-hidden="true" />
              </Kbd>
              to open
            </span>
          </div>
        </Command>
      </CommandDialog>
    </>
  )
}
