import type { ReactNode } from "react"

import { HistoryBackButton } from "@/components/HistoryBackButton"

const workspaceLabels = new Set(["member", "owner", "manager", "pt"])

interface PageShellProps {
  title: string
  description: string
  eyebrow?: string
  backHref?: string
  backLabel?: string
  actions?: ReactNode
  children: ReactNode
}

export function PageShell({
  title,
  description,
  eyebrow,
  backHref,
  backLabel,
  actions,
  children,
}: PageShellProps) {
  const context =
    eyebrow && !workspaceLabels.has(eyebrow.toLowerCase()) ? eyebrow : null

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 md:gap-8 md:py-8 xl:px-10">
      <header className="flex flex-col gap-4">
        {backHref ? (
          <HistoryBackButton
            fallbackHref={backHref}
            label={backLabel}
            variant="ghost"
            className="-ml-2 w-fit px-2 text-muted-foreground hover:text-foreground"
          />
        ) : null}

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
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
            <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
              {description}
            </p>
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

      {children}
    </div>
  )
}
