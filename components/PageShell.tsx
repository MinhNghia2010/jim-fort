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
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-5 px-4 py-5 sm:px-6 md:gap-7 md:py-8 xl:px-10">
      <header className="flex flex-col gap-3 border-b pb-4 md:pb-5">
        {backHref ? (
          <HistoryBackButton
            fallbackHref={backHref}
            label={backLabel}
            variant="ghost"
            className="w-fit px-0"
          />
        ) : null}

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            {context ? (
              <p className="text-sm font-medium wrap-anywhere text-muted-foreground">
                {context}
              </p>
            ) : null}
            <h1 className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-prose text-base text-muted-foreground">
              {description}
            </p>
          </div>
          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      </header>

      {children}
    </div>
  )
}
