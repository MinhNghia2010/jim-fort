"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { ChevronRight, CircleAlert, Eye, EyeOff, Loader2 } from "lucide-react"
import Link from "next/link"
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
  },
  {
    role: "manager",
    label: "Manager",
    email: "manager@gmail.com",
  },
  {
    role: "pt",
    label: "PT",
    email: "pt01@gmail.com",
  },
  {
    role: "member",
    label: "Member",
    email: "member@gmail.com",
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
    <div className="overflow-hidden rounded-card-lg border border-[var(--rim)] bg-[var(--glass)] text-card-foreground shadow-card backdrop-blur-xl">
      <AuthPanel title="Welcome back">
        <form action={formAction} className="flex flex-col gap-4 sm:gap-5">
          <FieldGroup className="gap-3 sm:gap-4">
            <Field data-invalid={isInvalid || undefined}>
              <FieldLabel htmlFor="email">Email address</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-11 rounded-2xl bg-[var(--glass-2)] px-4"
                required
                aria-invalid={isInvalid}
              />
            </Field>

            <Field data-invalid={isInvalid || undefined}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href="/auth/reset-password"
                  className="text-sm font-medium underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <InputGroup className="h-11 rounded-2xl bg-[var(--glass-2)] dark:bg-[var(--glass-2)]">
                <InputGroupInput
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="h-full px-4"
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
            className="h-11 w-full text-sm"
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
              "Sign in"
            )}
          </Button>
        </form>
      </AuthPanel>

      <section
        aria-labelledby="demo-accounts-heading"
        className="border-t px-5 py-4 sm:px-8 sm:py-6"
      >
        <h2
          id="demo-accounts-heading"
          className="text-xs font-semibold text-muted-foreground"
        >
          Demo accounts
        </h2>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {demoLoginAccounts.map((account) => {
            const isSelected = selectedDemoRole === account.role

            return (
              <form key={account.role} action={formAction}>
                <Button
                  type="submit"
                  variant="outline"
                  name="demoRole"
                  value={account.role}
                  className="h-auto min-h-11 w-full justify-between rounded-2xl bg-[var(--glass)] px-3 py-2 text-left shadow-none sm:px-3.5 sm:py-2.5"
                  disabled={pending}
                  aria-label={`Sign in as ${account.label}`}
                  onClick={() => setSelectedDemoRole(account.role)}
                >
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span>{account.label}</span>
                    <span className="hidden text-xs font-medium text-muted-foreground sm:block">
                      {account.email}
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
                      className="text-muted-foreground"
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
