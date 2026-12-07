import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"

type ManagerMembershipRecordRowProps = {
  memberName: string
  planName: string
  status: string
  createdAt: string
  createdLabel: string
  amount?: string
  href: string
  actionLabel: string
}

export function ManagerMembershipRecordRow({
  memberName,
  planName,
  status,
  createdAt,
  createdLabel,
  amount,
  href,
  actionLabel,
}: ManagerMembershipRecordRowProps) {
  return (
    <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 px-4 py-4 sm:px-6 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] @xl:items-center">
      <div className="min-w-0 text-sm wrap-anywhere">
        <p className="font-semibold text-foreground">{memberName}</p>
        <p className="text-muted-foreground">{planName}</p>
      </div>
      <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground @xl:col-span-1 @xl:col-start-2 @xl:row-start-1">
        <StatusBadge status={status} showDot />
        <time dateTime={createdAt}>
          <span className="sr-only">Created </span>
          {createdLabel}
        </time>
        {amount ? (
          <span className="font-medium text-foreground tabular-nums">
            <span className="sr-only">Amount </span>
            {amount}
          </span>
        ) : null}
      </div>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="col-start-2 row-start-1 @xl:col-start-3"
      >
        <Link href={href} aria-label={`${actionLabel} for ${memberName}`}>
          {actionLabel}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </Button>
    </li>
  )
}
