"use client"
import { createContext, useState, type ReactNode } from "react"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { generateMatches } from "@/lib/features/smart-pt-matching/actions"
import type { Recommendation } from "@/lib/features/smart-pt-matching/engine"
import { subscriptionWeekdays } from "@/lib/features/shared/subscriptions/detail-utils"
import { Skeleton } from "@/components/loading/Skeleton"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Result = NonNullable<Awaited<ReturnType<typeof generateMatches>>["result"]>
export const Applied = createContext<{
  row: Recommendation
  revision: number
} | null>(null)
export function SmartPtMatching({
  id,
  children,
}: {
  id: string
  children: ReactNode
}) {
  const [result, setResult] = useState<Result>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [applied, setApplied] = useState<{
    row: Recommendation
    revision: number
  } | null>(null)
  async function generate() {
    setBusy(true)
    setError("")
    setResult(undefined)
    try {
      const response = await generateMatches(id)
      if (response.error) setError(response.error)
      else setResult(response.result)
    } catch {
      setError("Could not load matches. Retry or propose a trainer manually.")
    } finally {
      setBusy(false)
    }
  }
  function apply(row: Recommendation) {
    setApplied((previous) => ({ row, revision: (previous?.revision ?? 0) + 1 }))
    toast.success("Draft updated. Review the schedule before sending.")
    requestAnimationFrame(() => document.getElementById("ptId")?.focus())
  }

  return (
    <Applied.Provider value={applied}>
      {id && (
        <Card className="@container min-w-0">
          <CardHeader>
            <CardTitle
              className="flex items-center gap-2"
              role="heading"
              aria-level={2}
            >
              <Sparkles className="size-4 text-primary" />
              AI Trainer Matching
            </CardTitle>
            <CardDescription>
              Compare verified schedules and trainer specialties. Applying a
              match only updates your draft.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm">
            <Button
              type="button"
              className="w-full @sm:w-fit"
              variant="outline"
              disabled={busy}
              onClick={generate}
            >
              <Sparkles data-icon="inline-start" />
              {busy
                ? "Checking matches…"
                : error
                  ? "Retry matching"
                  : result
                    ? "Refresh recommendations"
                    : "Generate AI Recommendations"}
            </Button>
            {error && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {busy && (
              <div role="status" className="grid gap-3">
                Checking availability and interpreting preferences…
                <Skeleton className="h-32 rounded-xl" />
              </div>
            )}
            {result && (
              <>
                <div role="status" className="grid gap-1 text-muted-foreground">
                  {result.intent ? (
                    <p>
                      AI interpretation ·{" "}
                      {[
                        ...result.intent.primary,
                        ...result.intent.secondary,
                        ...result.intent.coaching,
                      ]
                        .join(", ")
                        .replaceAll("_", " ") ||
                        "No additional goals identified"}
                      {result.intent.required.length
                        ? " · Required: " +
                          result.intent.required.join(", ").replaceAll("_", " ")
                        : ""}
                      {result.intent.flexibleDays.length ||
                      result.intent.flexibleTime
                        ? " · Flexibility mentioned. Only submitted hours are used."
                        : ""}
                    </p>
                  ) : (
                    <p>
                      AI interpretation unavailable or no supported text. Check
                      goals and requirements manually.
                    </p>
                  )}
                  {result.candidates.length > 0 && !result.explained && (
                    <p>AI explanation unavailable. Showing verified facts.</p>
                  )}
                  {Object.entries(result.excluded).map(([reason, count]) => (
                    <p key={reason}>
                      {reason} · {count}
                      {reason === "Working hours missing"
                        ? " — update the trainer’s staff profile."
                        : ""}
                    </p>
                  ))}
                </div>
                {!result.candidates.length ? (
                  <Alert>
                    <AlertDescription>
                      {!Object.keys(result.excluded).length
                        ? "No active trainers assigned to this facility."
                        : "No complete schedule found for the next seven start dates."}
                      Review working hours, capacity and member availability.
                      {result.partial && (
                        <p>
                          Partial alternative · {result.partial.name} can cover{" "}
                          {result.partial.slots
                            .map(
                              (x) =>
                                subscriptionWeekdays[x.day] +
                                " " +
                                x.start_time +
                                "–" +
                                x.end_time
                            )
                            .join(", ")}{" "}
                          at reduced frequency. Ask the member to revise
                          availability before proposing.
                        </p>
                      )}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <>
                    <p className="text-muted-foreground">
                      Scores weigh goals and schedule at 35% each, preferences
                      and workload at 15% each. Unknown criteria are omitted.
                      Scores do not predict success. Times in Vietnam.
                    </p>
                    <div className="grid items-start gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
                      {result.candidates.map((r, j) => (
                        <article
                          key={r.id}
                          className={cn(
                            "grid min-w-0 gap-3 rounded-xl border p-4 wrap-anywhere",
                            !j && "border-primary bg-primary/5"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant={j ? "secondary" : "default"}>
                              {j ? "#" + (j + 1) : "Best match"}
                            </Badge>
                            <strong className="tabular-nums">
                              {r.score} / 100
                            </strong>
                          </div>
                          <h3 className="text-base font-semibold">{r.name}</h3>
                          <Progress
                            value={r.score}
                            aria-label="Weighted match"
                            aria-valuenow={r.score}
                          />
                          <p className="text-muted-foreground">
                            {r.specialties.join(" · ").replaceAll("_", " ") ||
                              "Specialties unknown"}
                            {r.levels.length ? " / " + r.levels.join(", ") : ""}
                          </p>
                          <dl className="grid grid-cols-2 gap-2">
                            {Object.entries(r.scores).map(([key, value]) => (
                              <div key={key}>
                                <dt className="text-xs text-muted-foreground">
                                  {key}
                                </dt>
                                <dd className="font-medium tabular-nums">
                                  {value === null
                                    ? "N/A"
                                    : Math.round(value * 100) + "%"}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <div className="grid gap-1 border-y py-3">
                            <strong>
                              {r.slots.length} of {result.frequency} weekly ·{" "}
                              {result.total} total
                            </strong>
                            <span>Starts {r.start}</span>
                            {r.slots.map((slot) => (
                              <div
                                key={slot.day}
                                className="flex flex-wrap justify-between gap-1 tabular-nums"
                              >
                                <span>{subscriptionWeekdays[slot.day]}</span>
                                <span>
                                  {slot.start_time} – {slot.end_time}
                                </span>
                              </div>
                            ))}
                          </div>
                          <p>
                            Peak load · {r.load}
                            {r.capacity ? " / " + r.capacity : ""} sessions per
                            week
                          </p>
                          <p>
                            {result.explained && <strong>AI summary · </strong>}
                            {r.explanation}
                          </p>
                          {!!r.limits.length && (
                            <p className="text-muted-foreground">
                              {r.limits.join(" · ")}
                            </p>
                          )}
                          <Button
                            type="button"
                            variant={j ? "outline" : "default"}
                            onClick={() => apply(r)}
                          >
                            Apply Recommendation
                          </Button>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
      <div className="editor-columns grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)]">
        {children}
      </div>
    </Applied.Provider>
  )
}
