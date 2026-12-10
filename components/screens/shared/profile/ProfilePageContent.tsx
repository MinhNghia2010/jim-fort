import Link from "next/link"
import type { ReactNode } from "react"

import { getCurrentProfileData } from "@/app/(main)/profile/[username]/data"
import { PageShell } from "@/components/PageShell"
import { AppearanceSettings } from "@/components/theme/AppearanceSettings"
import { StatusBadge } from "@/components/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface ProfilePageContentProps {
  roleLabel: string
  children?: ReactNode
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

function formatDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "Not recorded"
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U"
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium wrap-anywhere">{value}</dd>
    </div>
  )
}

export async function ProfilePageContent({
  children,
  roleLabel,
}: ProfilePageContentProps) {
  const profile = await getCurrentProfileData()

  return (
    <PageShell
      title="Profile"
      description="Your contact details and workspace account."
      actions={
        <Button asChild>
          <Link href={`/profile/${profile.username}/edit`}>Edit profile</Link>
        </Button>
      }
    >
      <div
        className={cn(
          "grid items-start gap-4",
          children
            ? "xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
            : "max-w-3xl"
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="gap-0">
            <CardHeader className="flex flex-wrap items-center gap-4 border-b">
              <Avatar size="lg" aria-hidden="true">
                {profile.avatarUrl ? (
                  <AvatarImage src={profile.avatarUrl} alt="" />
                ) : null}
                <AvatarFallback>{getInitials(profile.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl leading-tight font-semibold wrap-anywhere">
                  {profile.name}
                </h2>
                <p className="wrap-anywhere text-muted-foreground">
                  @{profile.username}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{roleLabel}</Badge>
                <StatusBadge status="active" showDot />
              </div>
            </CardHeader>
            <CardContent>
              <dl aria-label="Account details" className="divide-y">
                <DetailRow label="Email address" value={profile.email} />
                <DetailRow
                  label="Phone"
                  value={profile.phone ?? "Not recorded"}
                />
                <DetailRow
                  label="Profile created"
                  value={formatDate(profile.createdAt)}
                />
                <DetailRow
                  label="Last updated"
                  value={formatDate(profile.updatedAt)}
                />
              </dl>
            </CardContent>
          </Card>
          <Card className="gap-0">
            <CardHeader className="border-b">
              <h2 className="text-base font-semibold">Appearance</h2>
            </CardHeader>
            <CardContent className="pt-6">
              <AppearanceSettings />
            </CardContent>
          </Card>
        </div>
        {children}
      </div>
    </PageShell>
  )
}
