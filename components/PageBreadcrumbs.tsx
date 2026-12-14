"use client"

import { Fragment, useSyncExternalStore } from "react"
import Link from "@/components/WorkspaceLink"
import {
  getPreviousAppPath,
  NAVIGATION_HISTORY_CHANGE_EVENT,
} from "@/components/NavigationHistoryTracker"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export type ParentPage = { label: string; href: string }

function subscribeToHistory(onChange: () => void) {
  window.addEventListener(NAVIGATION_HISTORY_CHANGE_EVENT, onChange)
  return () =>
    window.removeEventListener(NAVIGATION_HISTORY_CHANGE_EVENT, onChange)
}

export function PageBreadcrumbs({
  parents,
  current,
}: {
  parents: ParentPage[]
  current: string
}) {
  const previous = useSyncExternalStore(
    subscribeToHistory,
    getPreviousAppPath,
    () => null
  )

  return (
    <Breadcrumb>
      <BreadcrumbList className="min-h-8 gap-x-2 gap-y-0 text-[14px] leading-5">
        {parents.map(({ label, href }) => (
          <Fragment key={href}>
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbLink asChild>
                <Link
                  href={previous?.split("?")[0] === href ? previous : href}
                  className="truncate py-1.5 font-medium hover:underline"
                >
                  {label}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="opacity-65 [&>svg]:size-4" />
          </Fragment>
        ))}
        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage className="truncate">{current}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
