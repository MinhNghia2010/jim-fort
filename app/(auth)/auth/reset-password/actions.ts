"use server"

import { createServerClient } from "@supabase/ssr"
import { cookies, headers } from "next/headers"
import { z } from "zod"

export type RecoveryState =
  | { status: "sent" | "updated" }
  | { status: "error" | "restart"; message: string }
  | null

const restart = {
  status: "restart",
  message:
    "This link is invalid or has expired. Request a new link and open it in the same browser.",
} as const

// Never build an email link from a user-supplied redirect or an arbitrary Host.
async function recoveryUrl() {
  const origin = (await headers()).get("origin")
  const site = process.env.GYMFORT_SITE_URL?.replace(/\/$/, "")
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const configured = site || (vercel && "https://" + vercel)
  const local =
    origin === "http://localhost:3000" || origin === "http://127.0.0.1:3000"
  const isLocalDev = local && process.env.NODE_ENV === "development"
  const isConfigured = origin?.startsWith("https://") && origin === configured
  if (!isLocalDev && !isConfigured) return null
  return origin + "/auth/reset-password"
}

// Only persist the PKCE verifier. The recovery session exists in the server
// client for this one action, never in the user's regular sign-in cookies.
async function recoveryAuth() {
  const jar = await cookies()
  const name = "gf-recovery"
  const verifier = name + "-code-verifier"
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { name },
      cookies: {
        getAll: () => jar.getAll(verifier),
        setAll(items) {
          for (const item of items) {
            if (item.name !== verifier) continue
            jar.set(verifier, item.value, {
              path: "/auth/reset-password",
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
              maxAge: item.value ? 3600 : 0,
            })
          }
        },
      },
    }
  ).auth
}

export async function requestReset(
  _state: RecoveryState,
  form: FormData
): Promise<RecoveryState> {
  const email = z
    .email()
    .max(254)
    .safeParse(String(form.get("email") ?? "").trim())
  if (!email.success)
    return { status: "error", message: "Enter a valid email address." }
  const unavailable = {
    status: "error",
    message:
      "Password reset is temporarily unavailable. Please try again later.",
  } as const
  const redirectTo = await recoveryUrl()
  if (!redirectTo) return unavailable
  try {
    const auth = await recoveryAuth()
    const { error } = await auth.resetPasswordForEmail(email.data, {
      redirectTo,
    })
    // Even a delivery error can reveal whether the address has an account.
    if (error) console.warn("Password reset provider returned an error.")
    return { status: "sent" }
  } catch {
    return unavailable
  }
}

export async function finishReset(
  code: string,
  _state: RecoveryState,
  form: FormData
): Promise<RecoveryState> {
  if (typeof code !== "string" || !code || code.length > 512) return restart
  const password = form.get("password")
  if (typeof password !== "string" || password.length < 8)
    return { status: "error", message: "Use at least 8 characters." }
  if (form.get("confirmPassword") !== password)
    return { status: "error", message: "The passwords do not match." }

  try {
    const auth = await recoveryAuth()
    // Validate first so an ordinary typo doesn't consume the one-time code.
    const { data, error } = await auth.exchangeCodeForSession(code)
    if (error || !data.session) return restart
    try {
      const result = await auth.updateUser({ password })
      if (result.error)
        return {
          status: "restart",
          message:
            "Unable to save this password. Request a new link and choose a different password.",
        }
      return { status: "updated" }
    } finally {
      await auth.signOut({ scope: "local" }).catch(() => {})
    }
  } catch {
    return restart
  }
}
