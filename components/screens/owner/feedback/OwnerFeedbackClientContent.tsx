"use client"

import { useState } from "react"

import { PageShell } from "@/components/PageShell"
import { MetricStrip } from "@/components/MetricStrip"
import {
  OwnerFeedbackTable,
  type OwnerFeedbackRow,
} from "@/components/screens/owner/feedback/OwnerFeedbackTable"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  matchesTableMonthFilter,
} from "@/components/TableMonthFilter"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface OwnerFeedbackClientContentProps {
  feedbacks: readonly OwnerFeedbackRow[]
  errorMessage?: string
  managerActions?: boolean
}

const appTimeZone = "Asia/Ho_Chi_Minh"

function averageRatingLabel(feedbacks: readonly OwnerFeedbackRow[]) {
  const ratings = feedbacks.flatMap((feedback) =>
    feedback.rating ? [feedback.rating] : []
  )

  if (!ratings.length) {
    return "No ratings"
  }

  const average =
    ratings.reduce((total, rating) => total + rating, 0) / ratings.length

  return `${average.toFixed(1)}/5`
}

export function OwnerFeedbackClientContent({
  feedbacks,
  errorMessage,
  managerActions = false,
}: OwnerFeedbackClientContentProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const summaryFeedbacks =
    monthFilter === ALL_MONTHS_VALUE
      ? feedbacks
      : feedbacks.filter((feedback) =>
          matchesTableMonthFilter(feedback.createdAt, monthFilter, appTimeZone)
        )
  const respondedCount = summaryFeedbacks.filter(
    (feedback) => feedback.managerResponse !== null
  ).length
  const noResponseCount = summaryFeedbacks.length - respondedCount
  const isAllMonths = monthFilter === ALL_MONTHS_VALUE
  const selectedMonthLabel = getTableMonthFilterLabel(
    monthFilter,
    "Selected month"
  )
  const feedbackScope = isAllMonths
    ? "Facility feedback records"
    : `Facility feedback in ${selectedMonthLabel}`

  return (
    <PageShell title="Feedback" description="Member feedback and replies.">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Feedback could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <MetricStrip
        label="Feedback summary"
        items={[
          {
            label: "Total feedback",
            value: summaryFeedbacks.length,
            description: feedbackScope,
          },
          {
            label: "Responded",
            value: respondedCount,
            description: isAllMonths
              ? "Feedback with manager response"
              : `Responses in ${selectedMonthLabel}`,
          },
          {
            label: "No response",
            value: noResponseCount,
            description: isAllMonths
              ? "Waiting for a manager response"
              : `Waiting in ${selectedMonthLabel}`,
          },
          {
            label: "Average rating",
            value: averageRatingLabel(summaryFeedbacks),
            description: isAllMonths
              ? "Rated feedback only"
              : `Rated in ${selectedMonthLabel}`,
          },
        ]}
      />

      <OwnerFeedbackTable
        feedbacks={feedbacks}
        managerActions={managerActions}
        monthFilter={monthFilter}
        onMonthFilterChange={setMonthFilter}
      />
    </PageShell>
  )
}
