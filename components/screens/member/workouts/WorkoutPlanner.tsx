"use client"
import { useState, useId, useRef } from "react"
import {
  Check,
  ChevronRight,
  CalendarDays,
  Sparkles,
  RefreshCw,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/loading/Skeleton"
import {
  createWorkout,
  saveWorkout,
} from "@/lib/features/member/workouts/actions"
import {
  days,
  goals,
  gear,
  lengths,
  levels,
  choices,
  schedule,
  type Answers,
  type Plan,
  type Group,
} from "@/lib/features/member/workouts/plan"
import { cn } from "@/lib/utils"

function Question<T extends string | number>({
  label,
  values,
  value,
  onChange,
}: {
  label: string
  values: readonly T[]
  value: T
  onChange: (v: T) => void
}) {
  const id = useId()
  return (
    <FieldSet className="gap-3">
      <FieldLegend id={id}>{label}</FieldLegend>
      <RadioGroup
        className="grid gap-2 @lg:grid-cols-3"
        aria-labelledby={id}
        value={String(value)}
        onValueChange={(next) =>
          onChange(values.find((item) => String(item) === next)!)
        }
      >
        {values.map((item) => (
          <FieldLabel
            key={item}
            htmlFor={id + item}
            className={cn(
              "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border p-3",
              item === value ? "border-primary bg-primary/5" : "hover:bg-muted"
            )}
          >
            <RadioGroupItem id={id + item} value={String(item)} />
            {item}
            {typeof item === "number" ? " min" : ""}
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  )
}

export function WorkoutPlanner({ initial }: { initial: Plan | null }) {
  const [saved, setSaved] = useState(initial)
  const [plan, setPlan] = useState(initial)
  const [answers, setAnswers] = useState<Answers>(
    initial?.answers ?? {
      goal: "General fitness",
      level: "Beginner",
      equipment: "Bodyweight",
      minutes: 30,
      days: [],
    }
  )
  const [step, setStep] = useState(initial ? 2 : 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const top = useRef<HTMLDivElement>(null)
  function go(next: number) {
    setStep(next)
    setError("")
    requestAnimationFrame(() => top.current?.focus())
  }
  function update(values: Partial<Answers>) {
    setAnswers((a) => ({ ...a, ...values }))
  }
  function toggle(day: number) {
    update({
      days: answers.days.includes(day)
        ? answers.days.filter((x) => x !== day)
        : [...answers.days, day].sort((a, b) => a - b),
    })
  }
  async function generate() {
    setBusy(true)
    setError("")
    try {
      const response = await createWorkout(answers)
      if (response.plan) {
        setPlan(response.plan)
        go(2)
      } else setError(response.error ?? "Unable to build a plan.")
    } catch {
      setError("Unable to generate your workout. Try again.")
    } finally {
      setBusy(false)
    }
  }
  function swap(group: Group) {
    if (!plan) return
    const options = choices(plan.answers, group)
    setPlan({
      ...plan,
      edited: true,
      picks: {
        ...plan.picks,
        [group]:
          options[(options.indexOf(plan.picks[group]) + 1) % options.length],
      },
    })
  }
  async function save() {
    if (!plan) return
    setBusy(true)
    setError("")
    try {
      const result = await saveWorkout(plan)
      if (result.error) setError(result.error)
      else setSaved(plan)
    } catch {
      setError("Could not save. Check your connection and retry.")
    } finally {
      setBusy(false)
    }
  }
  const sessions = plan ? schedule(plan) : []
  return (
    <div ref={top} tabIndex={-1} className="grid min-w-0 gap-4 outline-none">
      {error && (
        <Alert role="alert" variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {step < 2 ? (
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
          <Card className="@container min-w-0">
            <CardHeader className="gap-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">
                  <Sparkles />
                  Workout planner
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Step {step + 1} of 2
                </span>
              </div>
              <Progress
                aria-label="Questionnaire progress"
                value={(step + 1) * 50}
              />
              <CardTitle role="heading" aria-level={2}>
                {step
                  ? "Make room in your week"
                  : "Tell us about your training"}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6">
              {busy ? (
                <div role="status" className="grid gap-3">
                  <span className="text-sm">
                    Choosing exercises for your week…
                  </span>
                  <Skeleton className="h-32 rounded-xl" />
                </div>
              ) : step === 0 ? (
                <>
                  <Question
                    label="What is your main goal?"
                    values={goals}
                    value={answers.goal}
                    onChange={(goal) => update({ goal })}
                  />
                  <Question
                    label="How experienced are you?"
                    values={levels}
                    value={answers.level}
                    onChange={(level) => update({ level })}
                  />
                  <Question
                    label="What equipment can you use?"
                    values={gear}
                    value={answers.equipment}
                    onChange={(equipment) => update({ equipment })}
                  />
                </>
              ) : (
                <>
                  <Question
                    label="How long can you train per session?"
                    values={lengths}
                    value={answers.minutes}
                    onChange={(minutes) => update({ minutes })}
                  />
                  <FieldSet className="gap-3">
                    <FieldLegend>Which days work for you?</FieldLegend>
                    <div className="grid grid-cols-3 gap-2 @lg:grid-cols-7">
                      {days.map((label, i) => (
                        <Button
                          key={label}
                          aria-label={label}
                          aria-pressed={answers.days.includes(i)}
                          variant={
                            answers.days.includes(i) ? "default" : "outline"
                          }
                          disabled={
                            !answers.days.includes(i) &&
                            answers.days.length >= 5
                          }
                          onClick={() => toggle(i)}
                        >
                          {label.slice(0, 3)}
                        </Button>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Choose one to five days. Include your existing PT
                      commitments when planning rest days.
                    </p>
                  </FieldSet>
                </>
              )}
              <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
                {step === 1 ? (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => go(0)}
                  >
                    Back
                  </Button>
                ) : saved ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAnswers(saved.answers)
                      setPlan(saved)
                      go(2)
                    }}
                  >
                    View saved plan
                  </Button>
                ) : null}
                {step === 0 ? (
                  <Button className="ml-auto" onClick={() => go(1)}>
                    Continue
                    <ChevronRight data-icon="inline-end" />
                  </Button>
                ) : (
                  <Button
                    disabled={busy || !answers.days.length}
                    onClick={generate}
                  >
                    <Sparkles data-icon="inline-start" />
                    Generate workout
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                Your week
              </CardTitle>
              <CardDescription>
                {answers.goal} · {answers.level} · {answers.equipment}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-7 gap-1">
                {days.map((d, i) => (
                  <div
                    key={d}
                    className={cn(
                      "flex h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs",
                      answers.days.includes(i)
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {d.slice(0, 1)}
                    {answers.days.includes(i) && <Check className="size-3" />}
                  </div>
                ))}
              </div>
              <p className="text-sm">
                {answers.days.length
                  ? answers.days.length +
                    " sessions · " +
                    answers.days.length * answers.minutes +
                    " min per week"
                  : "Select your training days in step 2."}
              </p>
              <p className="text-sm text-muted-foreground">
                AI selects exercises from a fixed list. Review your routine and
                swap movements before saving.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        plan && (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {plan.source === "AI"
                      ? "AI-selected exercises"
                      : "Template exercises"}
                    {plan.edited ? " · Edited" : ""}
                  </Badge>
                  <span role="status" className="text-sm text-muted-foreground">
                    {plan === saved
                      ? "Saved to your schedule"
                      : "Unsaved draft"}
                  </span>
                </div>
                <CardTitle>
                  {plan.answers.goal} · {sessions.length}{" "}
                  {sessions.length === 1 ? "day" : "days"} a week
                </CardTitle>
                <CardDescription>
                  {plan.answers.level} · {plan.answers.equipment} ·{" "}
                  {plan.answers.minutes} minutes per session
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                {plan.source === "Template" && (
                  <Alert>
                    <AlertDescription>
                      AI unavailable. This routine uses standard exercises. You
                      can save it or retry.
                    </AlertDescription>
                  </Alert>
                )}
                <p>
                  Swap an exercise to change it across the week. Use a
                  comfortable pace and rest between sets. Stop if you feel pain.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={busy}
                    variant="outline"
                    onClick={() => go(0)}
                  >
                    Edit answers
                  </Button>
                  {plan.source === "Template" && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={generate}
                    >
                      Retry AI
                    </Button>
                  )}
                  {saved && plan !== saved && (
                    <Button
                      disabled={busy}
                      variant="ghost"
                      onClick={() => {
                        setAnswers(saved.answers)
                        setPlan(saved)
                        setError("")
                      }}
                    >
                      Discard changes
                    </Button>
                  )}
                  <Button disabled={busy || plan === saved} onClick={save}>
                    <Check data-icon="inline-start" />
                    {busy
                      ? "Working…"
                      : plan === saved
                        ? "Saved"
                        : saved
                          ? "Replace saved plan"
                          : "Save workout"}
                  </Button>
                </div>
              </CardContent>
            </Card>
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sessions.map((session) => (
                <Card key={session.day} className="min-w-0">
                  <CardHeader>
                    <CardTitle>{days[session.day]}</CardTitle>
                    <CardDescription>
                      {session.title}
                      {session.block
                        ? " · " +
                          session.block +
                          " min strength block including rests"
                        : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ol className="divide-y">
                      {session.moves.map((move) => (
                        <li
                          key={move.name}
                          className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                        >
                          <div>
                            <p className="text-sm font-medium">{move.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {move.dose}
                            </p>
                          </div>
                          {move.group && (
                            <Button
                              disabled={busy}
                              size="icon-sm"
                              variant="outline"
                              aria-label={
                                "Swap " + move.name + " across the week"
                              }
                              onClick={() => swap(move.group!)}
                            >
                              <RefreshCw />
                            </Button>
                          )}
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )
      )}
    </div>
  )
}
