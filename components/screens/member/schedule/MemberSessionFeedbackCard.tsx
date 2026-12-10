import { CheckCheck } from "lucide-react"

import { markSessionFeedbackRead } from "@/app/(main)/member-actions"
import { StatusBadge } from "@/components/StatusBadge"
import { MemberActionForm } from "@/components/screens/member/MemberActionForm"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"

export type MemberSessionFeedback = {
  id: string
  feedback: string
  rating: number | null
  next_steps: string | null
  status: string
  sent_at: string
  member_read_at: string | null
  users: { full_name: string | null } | null
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

export function MemberSessionFeedbackCard({
  feedback,
  sessionId,
}: {
  feedback: MemberSessionFeedback | null
  sessionId: string
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold">
            Trainer feedback
          </h2>
          {feedback ? (
            <CardDescription className="wrap-break-word">
              {feedback.users?.full_name ?? "Trainer"} ·{" "}
              <time dateTime={feedback.sent_at}>
                {dateFormatter.format(new Date(feedback.sent_at))}
              </time>
            </CardDescription>
          ) : null}
        </div>
        {feedback ? (
          <div className="flex flex-wrap gap-2">
            {feedback.rating ? (
              <Badge variant="secondary">Rating {feedback.rating}/5</Badge>
            ) : null}
            <StatusBadge status={feedback.status} showDot />
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-4">
        {feedback ? (
          <>
            <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap">
              {feedback.feedback}
            </p>
            {feedback.next_steps ? (
              <div className="grid gap-1 rounded-2xl bg-muted/60 p-3">
                <h3 className="font-heading text-sm font-semibold">
                  Next steps
                </h3>
                <p className="text-sm leading-6 wrap-break-word whitespace-pre-wrap">
                  {feedback.next_steps}
                </p>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Your trainer hasn’t sent feedback for this session yet.
          </p>
        )}
      </CardContent>
      {feedback ? (
        <CardFooter>
          {feedback.status !== "read" ? (
            <MemberActionForm
              action={markSessionFeedbackRead}
              submitLabel="Mark as read"
            >
              <input type="hidden" name="sessionId" value={sessionId} />
              <input type="hidden" name="feedbackId" value={feedback.id} />
            </MemberActionForm>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <CheckCheck aria-hidden="true" className="size-4" />
              Read
              {feedback.member_read_at ? (
                <time dateTime={feedback.member_read_at}>
                  {dateFormatter.format(new Date(feedback.member_read_at))}
                </time>
              ) : null}
            </div>
          )}
        </CardFooter>
      ) : null}
    </Card>
  )
}
