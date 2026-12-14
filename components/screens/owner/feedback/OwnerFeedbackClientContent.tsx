"use client"

import { FeedbackInbox } from "@/components/screens/shared/messages/FeedbackInbox"
import { ChartSegment } from "@/components/ChartSegment"
import { useState } from "react"

import { PageShell } from "@/components/PageShell"

import {
  OwnerFeedbackTable,
  type OwnerFeedbackRow,
} from "@/components/screens/owner/feedback/OwnerFeedbackTable"
import { ALL_MONTHS_VALUE } from "@/components/TableMonthFilter"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface OwnerFeedbackClientContentProps {
  feedbacks: readonly OwnerFeedbackRow[]
  errorMessage?: string
  managerActions?: boolean
}

export function OwnerFeedbackClientContent({
  feedbacks,
  errorMessage,
  managerActions = false,
}: OwnerFeedbackClientContentProps) {
  const [view, setView] = useState<"Inbox" | "Table">("Inbox")
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  return (
    <PageShell
      title="Feedback"
      actions={
        <ChartSegment
          label="Feedback view"
          options={["Inbox", "Table"] as const}
          value={view}
          onChange={setView}
        />
      }
      description="Review member facility feedback and manager responses."
    >
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Feedback could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {view === "Inbox" ? (
        <FeedbackInbox
          items={feedbacks}
          viewer={managerActions ? "manager" : "owner"}
        />
      ) : (
        <OwnerFeedbackTable
          feedbacks={feedbacks}
          managerActions={managerActions}
          monthFilter={monthFilter}
          onMonthFilterChange={setMonthFilter}
        />
      )}
    </PageShell>
  )
}
