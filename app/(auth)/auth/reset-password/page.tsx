import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/AuthShell"

import { RecoveryForm } from "./RecoveryForm"

export const metadata: Metadata = {
  title: "Reset password | Jim Fort",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[]; error?: string }>
}) {
  const { code, error } = await searchParams
  const validCode =
    typeof code === "string" && code.length > 0 && code.length <= 512
  return (
    <AuthShell>
      <RecoveryForm
        key={validCode ? "update" : "request"}
        code={validCode ? code : undefined}
        invalid={Boolean(error || (code !== undefined && !validCode))}
      />
    </AuthShell>
  )
}
