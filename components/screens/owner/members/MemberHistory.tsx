"use client"

import { ChevronDown, ChevronRight } from "lucide-react"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

const previewSize = 4

type HistoryRow = {
  id: string
  title: string
  date: string
  status: string
  subscription?: { price: string; label: string; details: string }
}

function HistoryItem({ row }: { row: HistoryRow }) {
  const plan = row.subscription
  if (!plan)
    return (
      <li>
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0 flex-[1_1_150px] wrap-anywhere">
            <p className="font-medium">{row.title}</p>
            <p className="text-xs text-muted-foreground">{row.date}</p>
          </div>
          <StatusBadge status={row.status} showDot />
        </div>
      </li>
    )
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none flex-wrap items-center gap-3 py-3 hover:text-primary [&::-webkit-details-marker]:hidden">
          <strong className="min-w-0 flex-[1_1_120px] font-medium wrap-anywhere">
            {row.title}
          </strong>
          <span className="text-xs text-muted-foreground">{row.date}</span>
          <StatusBadge status={row.status} showDot>
            {plan.label}
          </StatusBadge>
          <b className="ml-auto font-semibold tabular-nums">{plan.price}</b>
          <ChevronRight className="size-4 transition-transform duration-200 ease-out-quart group-open:rotate-90" />
        </summary>
        <p className="pb-4 text-xs wrap-anywhere text-muted-foreground">
          {plan.details}
        </p>
      </details>
    </li>
  )
}

export function MemberHistory({
  title,
  rows,
  empty,
}: {
  title: string
  rows: HistoryRow[]
  empty: string
}) {
  return (
    <Card className="member-history px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        <span className="text-xs text-muted-foreground tabular-nums">
          {rows.length} total
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="my-auto py-4 text-center text-muted-foreground">
          {empty}
        </p>
      ) : (
        <ul className="divide-y">
          {rows.slice(0, previewSize).map((row) => (
            <HistoryItem key={row.id} row={row} />
          ))}
        </ul>
      )}
      {rows.length > previewSize && (
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              className="group mx-auto flex rounded-full"
            >
              <span className="group-data-[state=open]:hidden">View more</span>
              <span className="hidden group-data-[state=open]:inline">
                View less
              </span>
              <span className="sr-only">{title}</span>
              <ChevronDown className="size-4 transition-transform duration-200 ease-out-quart group-data-[state=open]:rotate-180" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="history-extra overflow-hidden">
            <ul
              aria-label={`More ${title.toLowerCase()}`}
              tabIndex={0}
              className="mt-3 max-h-[min(45dvh,20rem)] divide-y overflow-y-auto overscroll-contain border-t pr-1 outline-offset-[-2px]"
            >
              {rows.slice(previewSize).map((row) => (
                <HistoryItem key={row.id} row={row} />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Card>
  )
}
