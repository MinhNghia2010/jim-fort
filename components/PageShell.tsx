import type { ReactNode } from "react"

import { HistoryBackButton } from "@/components/HistoryBackButton"

const workspaceLabels = new Set(["member", "owner", "manager", "pt"])

interface PageShellProps {
  title: string
  description?: string
  eyebrow?: string
  backHref?: string
  backLabel?: string
  actions?: ReactNode
  /** "hero" renders a dark welcome banner, used on overview pages. */
  variant?: "default" | "hero"
  children: ReactNode
}

export function PageShell({
  title,
  description,
  eyebrow,
  backHref,
  backLabel,
  actions,
  variant = "default",
  children,
}: PageShellProps) {
  const context =
    eyebrow && !workspaceLabels.has(eyebrow.toLowerCase()) ? eyebrow : null
  const isHero = variant === "hero"

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 md:gap-7 md:py-8 xl:px-10">
      {isHero ? (
        <header className="relative isolate animate-fade-up overflow-hidden rounded-2xl bg-sidebar px-5 py-6 text-white shadow-card sm:px-8 sm:py-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-20 -z-10 size-80 rounded-full bg-brand/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 size-72 rounded-full bg-primary/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.035)_0_1px,transparent_1px_14px)]"
          />
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-col gap-2">
              {context ? (
                <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">
                  {context}
                </p>
              ) : null}
              <h1 className="font-heading text-[2rem] leading-[1.02] font-bold tracking-tight wrap-anywhere text-white sm:text-5xl">
                {title}
              </h1>
              {description ? (
                <p className="max-w-prose text-base text-sidebar-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            {actions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {actions}
              </div>
            ) : null}
          </div>
        </header>
      ) : (
        <header className="flex flex-col gap-3">
          {backHref ? (
            <HistoryBackButton
              fallbackHref={backHref}
              label={backLabel}
              variant="ghost"
              className="-ml-2 w-fit px-2 text-muted-foreground hover:text-foreground"
            />
          ) : null}

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1.5">
              {context ? (
                <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] wrap-anywhere text-primary uppercase">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-5 shrink-0 rounded-full bg-brand"
                  />
                  {context}
                </p>
              ) : null}
              <h1 className="font-heading text-[2rem] leading-[1.05] font-bold tracking-tight wrap-anywhere sm:text-[2.5rem]">
                {title}
              </h1>
              {description ? (
                <p className="max-w-prose text-base text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            {actions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {actions}
              </div>
            ) : null}
          </div>
          <div
            aria-hidden="true"
            className="relative h-px w-full bg-border after:absolute after:top-0 after:left-0 after:h-px after:w-16 after:bg-brand"
          />
        </header>
      )}

      <div className="motion-stagger contents">{children}</div>
    </div>
  )
}
