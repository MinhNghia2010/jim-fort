import { AuthShell } from "@/components/auth/AuthShell"

import { LoginForm, type LoginAction } from "./LoginForm"

interface LoginPageProps {
  action: LoginAction
}

export function LoginPage({ action }: LoginPageProps) {
  return (
    <AuthShell>
      <LoginForm action={action} />
    </AuthShell>
  )
}
