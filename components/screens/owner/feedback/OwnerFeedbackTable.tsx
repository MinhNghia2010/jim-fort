"use client"
import {
  SummaryGrid,
  Metric,
  Bars,
  Ring,
  shareOf,
} from "@/components/screens/shared/OverviewSummary"
import { TableToolbar } from "@/components/table/TableToolbar"

import { useState } from "react"
import { MessageSquare, Star } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import {
  RowQuickView,
  rowClickHandler,
  useQuickView,
} from "@/components/table/RowQuickView"
import { SortableTableHead } from "@/components/table/SortableTableHead"
import { countByStatus, StatusTabs } from "@/components/table/StatusTabs"
import {
  TablePageFooter,
  TABLE_ROWS_PER_PAGE,
} from "@/components/TablePagination"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterOptions,
  matchesTableMonthFilter,
  TableMonthFilter,
} from "@/components/TableMonthFilter"
import { TableRowActions } from "@/components/TableRowActions"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type FacilityFeedbackStatus =
  | "open"
  | "in_review"
  | "responded"
  | "closed"

export interface OwnerFeedbackRow {
  id: string
  subject: string
  message: string
  rating: number | null
  status: FacilityFeedbackStatus
  managerResponse: string | null
  respondedAt: string | null
  createdAt: string
  memberId?: string
  memberAvatar?: string | null
  facilityName?: string
  memberName: string
  memberPhone: string
  responderName: string | null
  responderRole: string | null
}

interface OwnerFeedbackTableProps {
  feedbacks: readonly OwnerFeedbackRow[]
  managerActions?: boolean
  monthFilter?: string
  onMonthFilterChange?: (value: string) => void
}

const feedbackSortOptions = [
  { value: "feedback_desc", label: "Latest" },
  { value: "feedback_asc", label: "Oldest" },
] as const

const memberSortOptions = [
  { value: "member_asc", label: "A-Z" },
  { value: "member_desc", label: "Z-A" },
] as const

const ratingSortOptions = [
  { value: "rating_desc", label: "High-Low" },
  { value: "rating_asc", label: "Low-High" },
] as const

const statusFilterOptions = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_review", label: "In review" },
  { value: "responded", label: "Responded" },
  { value: "closed", label: "Closed" },
  { value: "with_response", label: "With response" },
  { value: "unanswered", label: "No response" },
  { value: "rated", label: "Rated" },
] as const

const responseSortOptions = [
  { value: "response_desc", label: "Latest" },
  { value: "response_asc", label: "Oldest" },
] as const

type FeedbackSort =
  | (typeof feedbackSortOptions)[number]["value"]
  | (typeof memberSortOptions)[number]["value"]
  | (typeof ratingSortOptions)[number]["value"]
  | (typeof responseSortOptions)[number]["value"]

type FeedbackStatusFilter = (typeof statusFilterOptions)[number]["value"]

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})
const appTimeZone = "Asia/Ho_Chi_Minh"

const statusLabels: Record<FacilityFeedbackStatus, string> = {
  open: "Open",
  in_review: "In review",
  responded: "Responded",
  closed: "Closed",
}

function compareText(first: string | null, second: string | null) {
  return (first ?? "").localeCompare(second ?? "", undefined, {
    sensitivity: "base",
  })
}

function getDateValue(value: string | null, nullValue: number) {
  return value ? new Date(value).getTime() : nullValue
}

function sortFeedbacks(feedbacks: OwnerFeedbackRow[], sort: FeedbackSort) {
  return [...feedbacks].sort((first, second) => {
    if (sort === "feedback_asc") {
      return (
        getDateValue(first.createdAt, 0) - getDateValue(second.createdAt, 0)
      )
    }

    if (sort === "member_asc") {
      return compareText(first.memberName, second.memberName)
    }

    if (sort === "member_desc") {
      return compareText(second.memberName, first.memberName)
    }

    if (sort === "rating_desc") {
      return (second.rating ?? -1) - (first.rating ?? -1)
    }

    if (sort === "rating_asc") {
      return (
        (first.rating ?? Number.MAX_SAFE_INTEGER) -
        (second.rating ?? Number.MAX_SAFE_INTEGER)
      )
    }

    if (sort === "response_desc") {
      return (
        getDateValue(second.respondedAt, 0) - getDateValue(first.respondedAt, 0)
      )
    }

    if (sort === "response_asc") {
      return (
        getDateValue(first.respondedAt, Number.MAX_SAFE_INTEGER) -
        getDateValue(second.respondedAt, Number.MAX_SAFE_INTEGER)
      )
    }

    return getDateValue(second.createdAt, 0) - getDateValue(first.createdAt, 0)
  })
}

function ratingText(rating: number | null) {
  return rating ? `${rating}/5` : "No rating"
}

function feedbackSearchText(feedback: OwnerFeedbackRow) {
  return [
    feedback.subject,
    feedback.message,
    feedback.memberName,
    feedback.memberPhone,
    feedback.rating?.toString(),
    ratingText(feedback.rating),
    feedback.status,
    statusLabels[feedback.status],
    feedback.managerResponse,
    feedback.responderName,
    feedback.responderRole,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
}

function getManagerAction(feedback: OwnerFeedbackRow) {
  if (feedback.status === "responded") {
    return { label: "Update" }
  }

  if (feedback.status === "closed") {
    return { label: "View" }
  }

  return { label: "Respond" }
}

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

function matchesFeedback(row: OwnerFeedbackRow, filter: FeedbackStatusFilter) {
  if (filter === "with_response") return row.managerResponse !== null
  if (filter === "unanswered") return row.managerResponse === null
  if (filter === "rated") return !!row.rating
  return filter === "all" || filter === row.status
}
export function OwnerFeedbackTable({
  feedbacks,
  managerActions = false,
  monthFilter: controlledMonthFilter,
  onMonthFilterChange,
}: OwnerFeedbackTableProps) {
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<FeedbackSort>("feedback_desc")
  const [statusFilter, setStatusFilter] = useState<FeedbackStatusFilter>("all")
  const [internalMonthFilter, setInternalMonthFilter] =
    useState(ALL_MONTHS_VALUE)
  const [currentPage, setCurrentPage] = useState(1)
  const monthFilter = controlledMonthFilter ?? internalMonthFilter
  const normalizedSearch = search.trim().toLowerCase()
  const monthFilterOptions = getTableMonthFilterOptions(
    feedbacks,
    (feedback) => feedback.createdAt,
    appTimeZone
  )
  const scoped = feedbacks.filter((row) =>
    matchesTableMonthFilter(row.createdAt, monthFilter, appTimeZone)
  )
  const searchedFeedbacks = scoped.filter(
    (row) =>
      !normalizedSearch || feedbackSearchText(row).includes(normalizedSearch)
  )
  const statusTabs = countByStatus(
    searchedFeedbacks,
    statusFilterOptions,
    matchesFeedback
  )
  const filteredFeedbacks = searchedFeedbacks.filter((row) =>
    matchesFeedback(row, statusFilter)
  )
  const answered = scoped.filter((row) =>
    matchesFeedback(row, "with_response")
  ).length
  const rated = scoped.filter((row) => matchesFeedback(row, "rated"))
  function show(filter: FeedbackStatusFilter) {
    setSearch("")
    handleStatusFilterChange(filter)
  }
  const quickView = useQuickView(feedbacks, (feedback) => feedback.id)
  const viewed = quickView.selected
  const sortedFeedbacks = sortFeedbacks(filteredFeedbacks, sort)
  const totalPages = Math.max(
    1,
    Math.ceil(sortedFeedbacks.length / TABLE_ROWS_PER_PAGE)
  )
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * TABLE_ROWS_PER_PAGE
  const paginatedFeedbacks = sortedFeedbacks.slice(
    startIndex,
    startIndex + TABLE_ROWS_PER_PAGE
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  function handleSortChange(value: FeedbackSort) {
    setSort(value)
    setCurrentPage(1)
  }

  function handleStatusFilterChange(value: FeedbackStatusFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  function handleMonthFilterChange(value: string) {
    if (onMonthFilterChange) {
      onMonthFilterChange(value)
    } else {
      setInternalMonthFilter(value)
    }

    setCurrentPage(1)
  }

  return (
    <>
      <SummaryGrid label="Feedback summary">
        <Metric
          title="Total feedback"
          caption="Facility feedback"
          info="Feedback by status for the selected period."
          value={scoped.length}
          href="#feedback-records"
          action="View all"
          onAction={() => show("all")}
        >
          <Bars
            values={["open", "in_review", "responded", "closed"].map(
              (status) => scoped.filter((row) => row.status === status).length
            )}
          />
        </Metric>
        <Metric
          title="Responded"
          caption="With a reply"
          info="Includes closed feedback with a manager response."
          value={answered}
          href="#feedback-records"
          action="View responses"
          onAction={() => show("with_response")}
        >
          <Ring percent={shareOf(answered, scoped.length)} />
        </Metric>
        <Metric
          title="No response"
          caption="Without a reply"
          info="Feedback without a manager response."
          value={scoped.length - answered}
          href="#feedback-records"
          action="View unanswered"
          onAction={() => show("unanswered")}
        >
          <Ring percent={shareOf(scoped.length - answered, scoped.length)} />
        </Metric>
        <Metric
          title="Average rating"
          caption={rated.length + " ratings"}
          info="Average score and share of feedback with ratings."
          value={averageRatingLabel(rated)}
          href="#feedback-records"
          action="View ratings"
          onAction={() => show("rated")}
        >
          <Ring percent={shareOf(rated.length, scoped.length)} />
        </Metric>
      </SummaryGrid>
      <Card
        id="feedback-records"
        className="min-w-0 scroll-mt-24 gap-0 overflow-hidden py-0"
      >
        <CardContent className="px-0">
          <TableToolbar
            title="Facility feedback"
            noun="feedback"
            count={sortedFeedbacks.length}
            search={search}
            onSearchChange={handleSearchChange}
            sort={sort}
            onSortChange={handleSortChange}
            groups={[
              ["Feedback", feedbackSortOptions],
              ["Member", memberSortOptions],
              ["Rating", ratingSortOptions],
              ["Manager response", responseSortOptions],
            ]}
            tabs={
              <StatusTabs
                label="Filter feedback by status"
                value={statusFilter}
                options={statusTabs}
                onValueChange={handleStatusFilterChange}
              />
            }
          >
            <TableMonthFilter
              value={monthFilter}
              options={monthFilterOptions}
              onValueChange={handleMonthFilterChange}
              label="Filter feedback by created month"
            />
          </TableToolbar>
          <Table
            key={activePage}
            data-records="feedback"
            scrollLabel="Facility feedback"
            aria-label="Facility feedback"
            className="table-fixed [&_td]:overflow-hidden [&_td]:whitespace-normal [&_th]:whitespace-normal"
          >
            <TableHeader className="bg-muted/40">
              <TableRow>
                <SortableTableHead
                  label="Feedback"
                  value={sort}
                  options={feedbackSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="w-[max(150px,19cqw)]"
                  label="Member"
                  value={sort}
                  options={memberSortOptions}
                  onValueChange={handleSortChange}
                />
                <SortableTableHead
                  className="w-[max(114px,11cqw)]"
                  label="Rating"
                  value={sort}
                  options={ratingSortOptions}
                  onValueChange={handleSortChange}
                />
                <TableHead className="w-[max(136px,13cqw)]">Status</TableHead>
                <SortableTableHead
                  className="w-[max(200px,24cqw)]"
                  label="Manager response"
                  value={sort}
                  options={responseSortOptions}
                  onValueChange={handleSortChange}
                />
                <TableHead className="w-16 text-center">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedFeedbacks.length ? (
                paginatedFeedbacks.map((feedback) => {
                  const tableAction = managerActions
                    ? getManagerAction(feedback)
                    : { label: "View" }

                  return (
                    <TableRow
                      key={feedback.id}
                      className="cursor-pointer"
                      data-state={
                        quickView.isOpen && viewed?.id === feedback.id
                          ? "selected"
                          : undefined
                      }
                      onClick={rowClickHandler(() =>
                        quickView.open(feedback.id)
                      )}
                    >
                      <TableCell>
                        <div className="flex min-w-0 flex-col gap-1">
                          <button
                            type="button"
                            title={feedback.subject}
                            onClick={() => quickView.open(feedback.id)}
                            className="truncate rounded-sm text-left font-medium text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                          >
                            {feedback.subject}
                          </button>
                          <p
                            title={feedback.message}
                            className="line-clamp-2 text-muted-foreground"
                          >
                            {feedback.message}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {dateFormatter.format(new Date(feedback.createdAt))}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <p
                            title={feedback.memberName}
                            className="truncate font-medium"
                          >
                            {feedback.memberName}
                          </p>
                          <p
                            className="truncate text-xs text-muted-foreground"
                            title={feedback.memberPhone}
                          >
                            {feedback.memberPhone}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="max-w-full gap-1 truncate"
                        >
                          <Star aria-hidden="true" />
                          {ratingText(feedback.rating)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <StatusBadge
                            status={feedback.status}
                            showDot
                            className="max-w-full truncate"
                          >
                            {statusLabels[feedback.status]}
                          </StatusBadge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {feedback.managerResponse ? (
                          <div className="flex min-w-0 flex-col gap-1">
                            <p
                              title={feedback.managerResponse}
                              className="line-clamp-2"
                            >
                              {feedback.managerResponse}
                            </p>
                            <p
                              title={[
                                feedback.responderName ?? "Unknown responder",
                                feedback.responderRole
                                  ? `(${feedback.responderRole})`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" ")}
                              className="truncate text-xs text-muted-foreground"
                            >
                              {feedback.responderName ?? "Unknown responder"}
                              {feedback.responderRole
                                ? ` (${feedback.responderRole})`
                                : ""}
                            </p>
                            {feedback.respondedAt ? (
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {dateFormatter.format(
                                  new Date(feedback.respondedAt)
                                )}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="block truncate text-muted-foreground">
                            No response yet
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="w-16 text-center">
                        <TableRowActions
                          label={`${tableAction.label} ${feedback.subject}`}
                          actions={[
                            {
                              href: `/feedback/${feedback.id}`,
                              label: tableAction.label,
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-64">
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <MessageSquare />
                        </EmptyMedia>
                        <EmptyTitle>No feedback found</EmptyTitle>
                        <EmptyDescription>
                          Try a different search term or status filter.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePageFooter
            count={sortedFeedbacks.length}
            activePage={activePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>

      <RowQuickView
        open={quickView.isOpen}
        onClose={quickView.close}
        title={viewed?.subject ?? ""}
        description={
          viewed ? dateFormatter.format(new Date(viewed.createdAt)) : undefined
        }
        badge={
          viewed ? (
            <>
              <StatusBadge status={viewed.status} showDot>
                {statusLabels[viewed.status]}
              </StatusBadge>
              <Badge variant="secondary" className="gap-1">
                <Star aria-hidden="true" />
                {ratingText(viewed.rating)}
              </Badge>
            </>
          ) : null
        }
        fields={
          viewed
            ? [
                { label: "Member", value: viewed.memberName },
                { label: "Phone", value: viewed.memberPhone },
              ]
            : []
        }
        primaryAction={
          viewed
            ? {
                label: managerActions
                  ? getManagerAction(viewed).label
                  : "Open feedback",
                href: `/feedback/${viewed.id}`,
              }
            : undefined
        }
      >
        {viewed ? (
          <div className="mt-6 flex flex-col gap-4">
            <section className="rounded-2xl bg-muted/50 p-4">
              <h3 className="text-xs font-medium text-muted-foreground">
                Message
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                {viewed.message}
              </p>
            </section>
            <section className="rounded-2xl border p-4">
              <h3 className="text-xs font-medium text-muted-foreground">
                {viewed.managerResponse
                  ? `Response from ${viewed.responderName ?? "the team"}`
                  : "Response"}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                {viewed.managerResponse ?? "No response yet."}
              </p>
              {viewed.respondedAt ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {dateFormatter.format(new Date(viewed.respondedAt))}
                </p>
              ) : null}
            </section>
          </div>
        ) : null}
      </RowQuickView>
    </>
  )
}
