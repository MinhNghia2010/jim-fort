import type { ReactNode } from "react"

import { AnimatedTitle } from "@/components/AnimatedTitle"
import { HistoryBackButton } from "@/components/HistoryBackButton"
import { SectionTabs } from "@/components/SectionTabs"
import { cn } from "@/lib/utils"

const workspaceLabels = new Set(["member", "owner", "manager", "pt"])

interface PageShellProps {
  title: string
  description?: string
  eyebrow?: string
  back?: ReactNode
  backHref?: string
  backLabel?: string
  actions?: ReactNode
  children: ReactNode
}

interface PageFrameProps {
  title: ReactNode
  eyebrow?: ReactNode
  back?: ReactNode
  actions?: ReactNode
  loadingLabel?: string
  children: ReactNode
}

/** Both the route fallback and the resolved page use the same spacing and tabs. */
export function PageFrame({
  title,
  eyebrow,
  back,
  actions,
  loadingLabel,
  children,
}: PageFrameProps) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-6",
        !loadingLabel && "workspace-page"
      )}
    >
      {loadingLabel && (
        <span role="status" className="sr-only">
          {loadingLabel}
        </span>
      )}
      <header className="flex flex-col gap-3">
        {back}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div
            className={cn(
              "flex min-w-0 flex-col gap-1.5",
              loadingLabel && "delayed-reveal"
            )}
          >
            {eyebrow}
            <h1 className="font-heading text-[2rem] leading-[1.05] font-semibold tracking-[-0.025em] wrap-anywhere sm:text-[2.35rem]">
              {title}
            </h1>
          </div>
          <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center gap-2 empty:hidden sm:justify-end">
            <SectionTabs />
            {actions && (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-2",
                  loadingLabel ? "delayed-reveal" : "animate-rise-sm"
                )}
              >
                {actions}
              </div>
            )}
          </div>
        </div>
      </header>
      <div
        data-route-pending={loadingLabel ? "" : undefined}
        aria-busy={loadingLabel ? true : undefined}
        className={cn(
          "flex min-w-0 flex-col gap-4 md:gap-5",
          loadingLabel ? "loading-sections" : "rise-stagger"
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function PageShell({
  title,
  eyebrow,
  back,
  backHref,
  backLabel,
  actions,
  children,
}: PageShellProps) {
  return (
    <PageFrame
      title={<AnimatedTitle key={title} text={title} />}
      eyebrow={
        eyebrow && !workspaceLabels.has(eyebrow.toLowerCase()) ? (
          <p className="animate-rise-sm text-[13px] font-semibold wrap-anywhere text-muted-foreground">
            {eyebrow}
          </p>
        ) : null
      }
      back={
        back ??
        (backHref ? (
          <HistoryBackButton
            fallbackHref={backHref}
            label={backLabel}
            variant="secondary"
            size="sm"
            className="w-fit"
          />
        ) : null)
      }
      actions={actions}
    >
      {children}
    </PageFrame>
  )
}
