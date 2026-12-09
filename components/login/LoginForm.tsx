"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import {
  ArrowRight,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Crown,
  Dumbbell,
  Eye,
  EyeOff,
  Loader2,
  UserRound,
} from "lucide-react"
import { toast } from "sonner"

import { AuthPanel } from "@/components/auth/AuthPanel"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  initialLoginActionState,
  type LoginActionState,
} from "@/lib/auth/login"

export type LoginAction = (
  state: LoginActionState,
  formData: FormData
) => Promise<LoginActionState>

interface LoginFormProps {
  action: LoginAction
}

const demoLoginAccounts = [
  {
    role: "owner",
    label: "Owner",
    email: "owner@gmail.com",
    icon: Crown,
  },
  {
    role: "manager",
    label: "Manager",
    email: "manager@gmail.com",
    icon: ClipboardList,
  },
  {
    role: "pt",
    label: "PT",
    email: "pt01@gmail.com",
    icon: Dumbbell,
  },
  {
    role: "member",
    label: "Member",
    email: "member@gmail.com",
    icon: UserRound,
  },
] as const

type DemoLoginRole = (typeof demoLoginAccounts)[number]["role"]

export function LoginForm({ action }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [selectedDemoRole, setSelectedDemoRole] =
    useState<DemoLoginRole | null>(null)
  const [state, formAction, pending] = useActionState(
    action,
    initialLoginActionState
  )
  const wasPending = useRef(false)
  const isInvalid = Boolean(state.error)

  useEffect(() => {
    if (pending) {
      wasPending.current = true
      return
    }

    if (!wasPending.current) {
      return
    }

    wasPending.current = false

    if (state.error) {
      toast.error(state.error)
    }
  }, [pending, state.error])

  return (
    <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl shadow-slate-900/5">
      <div
        aria-hidden="true"
        className="h-1 bg-linear-to-r from-brand to-primary"
      />
      <AuthPanel
        title="Welcome back"
        description="Sign in to your Jim Fort workspace."
      >
        <form action={formAction} className="flex flex-col gap-5">
          <FieldGroup className="gap-4">
            <Field data-invalid={isInvalid || undefined}>
              <FieldLabel htmlFor="email">Email address</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-11 px-3"
                placeholder="you@example.com"
                required
                aria-invalid={isInvalid}
              />
            </Field>

            <Field data-invalid={isInvalid || undefined}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <InputGroup className="h-11">
                <InputGroupInput
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="h-full px-3"
                  required
                  aria-invalid={isInvalid}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-controls="password"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>

            {state.error ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}

            <Field orientation="horizontal" className="items-center gap-2">
              <Checkbox id="remember" name="remember" defaultChecked />
              <FieldLabel htmlFor="remember" className="font-normal">
                Keep me signed in
              </FieldLabel>
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base"
            disabled={pending}
            onClick={() => setSelectedDemoRole(null)}
          >
            {pending && selectedDemoRole === null ? (
              <>
                <Loader2
                  data-icon="inline-start"
                  className="motion-safe:animate-spin"
                />
                Signing in
              </>
            ) : (
              <>
                Sign in
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </AuthPanel>

      <section
        aria-labelledby="demo-accounts-heading"
        className="border-t bg-muted/60 px-6 pt-5 pb-6 sm:px-8"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="demo-accounts-heading"
            className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase"
          >
            Demo accounts
          </h2>
          <span className="text-xs text-muted-foreground">
            One-click sign in
          </span>
        </div>

        <div className="mt-3 grid gap-2 min-[420px]:grid-cols-2">
          {demoLoginAccounts.map((account) => {
            const isSelected = selectedDemoRole === account.role
            const Icon = account.icon

            return (
              <form key={account.role} action={formAction}>
                <Button
                  type="submit"
                  variant="outline"
                  name="demoRole"
                  value={account.role}
                  className="group/demo h-auto min-h-14 w-full justify-start gap-3 px-3 py-2 text-left font-normal whitespace-normal hover:border-primary/40 hover:bg-accent"
                  disabled={pending}
                  aria-label={`Sign in as ${account.label}`}
                  onClick={() => setSelectedDemoRole(account.role)}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground transition-colors group-hover/demo:bg-primary group-hover/demo:text-primary-foreground"
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="font-semibold">{account.label}</span>
                    <span className="text-xs font-normal break-words text-muted-foreground">
                      {account.email.split("@")[0]}
                      <wbr />@{account.email.split("@")[1]}
                    </span>
                  </span>
                  {pending && isSelected ? (
                    <Loader2
                      aria-hidden="true"
                      className="motion-safe:animate-spin"
                    />
                  ) : (
                    <ChevronRight
                      aria-hidden="true"
                      className="text-muted-foreground transition-transform group-hover/demo:translate-x-0.5"
                    />
                  )}
                </Button>
              </form>
            )
          })}
        </div>
      </section>
    </div>
  )
}
