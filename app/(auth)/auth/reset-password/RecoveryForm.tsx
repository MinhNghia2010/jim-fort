"use client"

import Link from "next/link"
import { useActionState } from "react"

import { AuthPanel } from "@/components/auth/AuthPanel"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { finishReset, requestReset } from "./actions"

export function RecoveryForm({
  code,
  invalid,
}: {
  code?: string
  invalid: boolean
}) {
  const [state, action, pending] = useActionState(
    code ? finishReset.bind(null, code) : requestReset,
    null
  )
  const message = invalid
    ? "This link is invalid or has expired."
    : state?.status === "restart"
      ? state.message
      : null
  const title = message
    ? "Request a new link"
    : state?.status === "sent"
      ? "Check your email"
      : state?.status === "updated"
        ? "Password updated"
        : code
          ? "Choose a new password"
          : "Reset your password"

  return (
    <div className="rounded-card-lg border border-[var(--rim)] bg-[var(--glass)] text-sm text-card-foreground shadow-card backdrop-blur-xl">
      <AuthPanel title={title}>
        {message ? (
          <>
            <p role="alert">{message}</p>
            <Link
              className="underline underline-offset-4"
              href="/auth/reset-password"
            >
              Request a new reset link
            </Link>
          </>
        ) : state?.status === "sent" ? (
          <p role="status">
            If an account matches this email, a reset link will arrive shortly.
            Open the latest link in this browser.
          </p>
        ) : state?.status === "updated" ? (
          <p role="status">Sign in with your new password.</p>
        ) : (
          <form action={action} className="flex flex-col gap-5">
            {code ? (
              <>
                <Field>
                  <FieldLabel htmlFor="password">New password</FieldLabel>
                  <Input
                    type="password"
                    id="password"
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="h-11 rounded-2xl px-4"
                    aria-describedby="password-hint"
                  />
                  <p id="password-hint" className="text-muted-foreground">
                    Use at least 8 characters.
                  </p>
                </Field>
                <Field>
                  <FieldLabel htmlFor="confirmPassword">
                    Confirm new password
                  </FieldLabel>
                  <Input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="h-11 rounded-2xl px-4"
                  />
                </Field>
              </>
            ) : (
              <Field>
                <FieldLabel htmlFor="email">Email address</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  className="h-11 rounded-2xl px-4"
                />
              </Field>
            )}
            {state?.status === "error" && (
              <p role="alert" className="text-destructive">
                {state.message}
              </p>
            )}
            <Button type="submit" className="h-11" disabled={pending}>
              {pending
                ? "Please wait…"
                : code
                  ? "Update password"
                  : "Send reset link"}
            </Button>
          </form>
        )}
        <Link href="/login" className="self-start underline underline-offset-4">
          Back to sign in
        </Link>
      </AuthPanel>
    </div>
  )
}
