import type { ReactNode } from "react"
import Image from "next/image"
import { CalendarCheck2, Dumbbell, ShieldCheck, Users } from "lucide-react"

interface AuthShellProps {
  children: ReactNode
}

const highlights = [
  { icon: Users, label: "Members & subscriptions" },
  { icon: CalendarCheck2, label: "PT sessions & schedules" },
  { icon: ShieldCheck, label: "Role-based workspaces" },
] as const

function BrandMark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-lg bg-linear-to-br from-brand to-primary text-brand-foreground shadow-md shadow-black/20">
        <Dumbbell aria-hidden="true" className="size-5" />
      </span>
      <span className="grid leading-none">
        <span
          className={
            tone === "dark"
              ? "font-heading text-2xl font-bold tracking-wide text-white uppercase"
              : "font-heading text-2xl font-bold tracking-wide text-foreground uppercase"
          }
        >
          Jim Fort
        </span>
        <span
          className={
            tone === "dark"
              ? "mt-1 text-[0.7rem] font-semibold tracking-[0.16em] text-sidebar-foreground uppercase"
              : "mt-1 text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase"
          }
        >
          Gym operations
        </span>
      </span>
    </div>
  )
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="grid min-h-svh bg-background text-foreground lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Image
          src="/login-gym.webp"
          alt=""
          fill
          priority
          sizes="55vw"
          className="object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-sidebar via-sidebar/75 to-sidebar/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-1 bg-linear-to-b from-brand via-primary to-transparent"
        />

        <div className="relative">
          <BrandMark />
        </div>

        <div className="relative flex max-w-xl flex-col gap-6">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
            <span
              aria-hidden="true"
              className="h-0.5 w-6 rounded-full bg-brand"
            />
            One workspace for the whole floor
          </p>
          <p className="font-heading text-6xl leading-[0.92] font-bold tracking-tight text-balance text-white uppercase xl:text-7xl">
            Run every rep of your gym.
          </p>
          <p className="max-w-md text-lg leading-relaxed text-sidebar-foreground">
            Facilities, memberships, trainers, schedules and payments in one
            place for owners, managers, PTs and members.
          </p>
          <ul className="flex flex-wrap gap-2">
            {highlights.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm"
              >
                <Icon aria-hidden="true" className="size-4 text-brand" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex flex-col items-center justify-center gap-8 px-4 py-8 sm:px-8 sm:py-12">
        <div className="lg:hidden">
          <BrandMark tone="light" />
        </div>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </main>
  )
}
