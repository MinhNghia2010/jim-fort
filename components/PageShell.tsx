import type { ReactNode } from "react"

import { PageHeading, PendingHeader } from "@/components/WorkspaceTitle"
import { PageBreadcrumbs, type ParentPage } from "@/components/PageBreadcrumbs"
import { SectionTabs } from "@/components/SectionTabs"
import { cn } from "@/lib/utils"

const workspaceLabels = new Set(["member", "owner", "manager", "pt"])

interface PageShellProps {
  title: string
  description?: string
  eyebrow?: string
  back?: ReactNode
  parents?: ParentPage[]
  breadcrumbTitle?: string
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
  const header = (
    <header
      className={cn(
        "grid min-w-0 grid-cols-1 gap-x-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end",
        back ? "gap-y-3" : "gap-y-4"
      )}
    >
      <div className="flex max-w-full min-w-0 flex-col gap-1.5 justify-self-start">
        {eyebrow}
        <PageHeading breadcrumbs={loadingLabel ? undefined : back}>
          {title}
        </PageHeading>
      </div>
      {back && (
        <div className="min-w-0 sm:col-span-2 sm:row-start-2">{back}</div>
      )}
      <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2 empty:hidden sm:col-start-2 sm:row-start-1 sm:justify-end">
        <SectionTabs />
        {actions && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-2",
              !loadingLabel && "workspace-actions"
            )}
          >
            {actions}
          </div>
        )}
      </div>
    </header>
  )

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-4 pt-4 pb-6 md:gap-5 md:pt-6",
        loadingLabel ? "workspace-loading" : "workspace-page"
      )}
    >
      {loadingLabel && (
        <span role="status" className="sr-only">
          {loadingLabel}
        </span>
      )}
      {loadingLabel ? <PendingHeader>{header}</PendingHeader> : header}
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
  parents,
  breadcrumbTitle,
  actions,
  children,
}: PageShellProps) {
  return (
    <PageFrame
      title={title}
      eyebrow={
        eyebrow && !workspaceLabels.has(eyebrow.toLowerCase()) ? (
          <p className="animate-rise-sm text-[13px] font-semibold wrap-anywhere text-muted-foreground">
            {eyebrow}
          </p>
        ) : null
      }
      back={
        back ??
        (parents && (
          <PageBreadcrumbs
            parents={parents}
            current={breadcrumbTitle ?? title}
          />
        ))
      }
      actions={actions}
    >
      {children}
    </PageFrame>
  )
}
