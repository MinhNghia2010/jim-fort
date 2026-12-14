"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowDown,
  ArrowRight,
  Check,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Dumbbell,
  SlidersHorizontal,
  UserRoundCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetHeader,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet"

const steps = [
  {
    title: "Choose a PT plan",
    icon: Dumbbell,
    color: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    detail: (
      <>
        Select <strong>Start PT setup</strong> on a personal training plan. This
        opens your subscription so you can set up training before you pay.
      </>
    ),
  },
  {
    title: "Set your preferences",
    icon: SlidersHorizontal,
    color: "bg-violet-500/10 text-violet-800 dark:text-violet-300",
    detail: (
      <>
        Select <strong>Add preferences</strong> and share your goals, preferred
        trainer and available times. Choose <strong>Send request</strong> so the
        gym manager can propose a trainer and weekly schedule.
      </>
    ),
  },
  {
    title: "Review your trainer",
    icon: UserRoundCheck,
    color: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    detail: (
      <>
        Open the proposal in <strong>Subscriptions</strong>. Choose{" "}
        <strong>Accept assignment</strong> if the trainer and times work for
        you. Otherwise, reject the proposal and tell the manager what you’d like
        to change.
      </>
    ),
  },
  {
    title: "Pay and activate",
    icon: CreditCard,
    color: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    detail: (
      <>
        After you accept, open your plan in <strong>Subscriptions</strong>.
        Review the total, apply a voucher if you have one, and complete
        checkout. Your membership becomes active when payment succeeds.
      </>
    ),
  },
]

export function PersonalTrainingGuide() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="link" size="sm" className="px-0">
          <CircleHelp /> How PT works
        </Button>
      </SheetTrigger>
      <SheetContent className="record-sheet gap-0 overflow-hidden">
        <SheetHeader className="shrink-0 border-b px-5 pr-12">
          <SheetTitle className="text-lg font-semibold tracking-tight">
            How personal training starts
          </SheetTitle>
          <SheetDescription className="text-[13px]">
            Set your preferences, accept your trainer, then pay from
            Subscriptions.
          </SheetDescription>
        </SheetHeader>
        <Walkthrough />
      </SheetContent>
    </Sheet>
  )
}

function Walkthrough() {
  const current = useRef<HTMLLIElement>(null)
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(true)
  const guideId = useId()
  const last = index === steps.length - 1

  function select(next: number) {
    setExpanded(next !== index || !expanded)
    setIndex(next)
  }

  function revealStep() {
    current.current?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    })
  }

  useEffect(() => {
    if (expanded) revealStep()
  }, [index, expanded])

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[radial-gradient(circle,var(--border)_1px,transparent_1.5px)] bg-size-[22px_22px] px-4 py-5">
        <ol className="w-full max-w-[424px]">
          {steps.map(({ title, icon: Icon, color, detail }, i) => (
            <li
              key={title}
              ref={index === i ? current : null}
              className="scroll-my-4"
            >
              {i > 0 && (
                <div
                  aria-hidden
                  className="relative grid h-8 place-items-center"
                >
                  <span className="absolute inset-y-0 w-px bg-border" />
                  <span
                    className="absolute inset-y-0 w-0.5 origin-top scale-y-0 bg-primary transition-transform duration-700 ease-in-out data-[passed=true]:scale-y-100"
                    data-passed={i <= index}
                  />
                  <span
                    className="relative rounded-full border bg-[var(--glass-3)] p-1 text-muted-foreground transition-colors duration-500 ease-in-out data-[passed=true]:border-transparent data-[passed=true]:bg-primary data-[passed=true]:text-primary-foreground"
                    data-passed={i <= index}
                  >
                    <ArrowDown size={13} />
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => select(i)}
                aria-expanded={expanded && index === i}
                aria-controls={guideId + "-detail-" + i}
                aria-current={index === i ? "step" : undefined}
                className="flex w-full items-center gap-3 rounded-2xl border bg-[var(--glass-3)] p-3 text-left shadow-sm transition-[border-color,box-shadow] duration-500 ease-in-out hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring aria-[current=step]:border-primary aria-[current=step]:shadow-lift"
              >
                <span
                  className={
                    "grid size-9 shrink-0 place-items-center rounded-xl " +
                    color
                  }
                >
                  <Icon size={17} />
                </span>
                <span className="grid gap-0.5">
                  <span className="text-xs text-muted-foreground">
                    Step {i + 1}
                  </span>
                  <span className="font-semibold">{title}</span>
                </span>
                {i < index && <Check className="ml-auto size-4 text-success" />}
              </button>
              <div
                id={guideId + "-detail-" + i}
                aria-hidden={!expanded || index !== i}
                className="grid grid-rows-[1fr] opacity-100 transition-[grid-template-rows,opacity] duration-500 ease-in-out aria-hidden:grid-rows-[0fr] aria-hidden:opacity-0"
                onTransitionEnd={(event) => {
                  if (
                    event.propertyName === "grid-template-rows" &&
                    expanded &&
                    index === i
                  )
                    revealStep()
                }}
              >
                <div className="min-h-0 overflow-hidden">
                  <p className="px-2 pt-3 text-[13px] leading-relaxed text-muted-foreground [&_strong]:text-foreground">
                    {detail}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <SheetFooter className="shrink-0 gap-3 border-t">
        <div className="flex items-center justify-between gap-2">
          <span
            aria-live="polite"
            className="text-xs font-semibold text-muted-foreground"
          >
            Step {index + 1} of {steps.length}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Previous step"
              disabled={!index}
              onClick={() => select(index - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Next step"
              disabled={last}
              onClick={() => select(index + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <SheetClose asChild>
          <Button asChild className="w-full">
            <Link href="/subscriptions">
              View subscriptions <ArrowRight />
            </Link>
          </Button>
        </SheetClose>
      </SheetFooter>
    </>
  )
}
