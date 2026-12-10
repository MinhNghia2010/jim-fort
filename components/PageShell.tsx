import type { ReactNode } from "react"

import { AnimatedTitle } from "@/components/AnimatedTitle"
import { HistoryBackButton } from "@/components/HistoryBackButton"
import { SectionTabs } from "@/components/SectionTabs"

const workspaceLabels = new Set(["member", "owner", "manager", "pt"])

interface PageShellProps {
  title: string
  description?: string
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
    <div className="flex w-full min-w-0 flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-6">
      <header className="flex flex-col gap-3">
        {backHref ? (
          <HistoryBackButton
            fallbackHref={backHref}
            label={backLabel}
            variant="secondary"
            size="sm"
            className="w-fit animate-rise-sm"
          />
        ) : null}

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            {context ? (
              <p className="animate-rise-sm text-[13px] font-semibold wrap-anywhere text-muted-foreground">
                {context}
              </p>
            ) : null}
            <h1 className="font-heading text-[2rem] leading-[1.05] font-semibold tracking-[-0.025em] wrap-anywhere sm:text-[2.35rem]">
              <AnimatedTitle text={title} />
            </h1>
            {description ? (
              <p className="max-w-prose animate-rise-sm text-sm text-muted-foreground [animation-delay:120ms]">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center gap-2 empty:hidden sm:justify-end">
            <SectionTabs />
            {actions ? (
              <div className="flex animate-rise-sm flex-wrap items-center gap-2 [animation-delay:160ms]">
                {actions}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className="rise-stagger flex min-w-0 flex-col gap-4 md:gap-5">
        {children}
      </div>
    </div>
  )
}
