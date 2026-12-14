"use client"

import { useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"
import Link from "next/link"
import { Pencil } from "lucide-react"

import type { CurrentProfileData } from "@/app/(main)/profile/[username]/data"

import { AppearanceSettings } from "@/components/theme/AppearanceSettings"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

function formatDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "Not recorded"
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
      <p className="mt-0.5 text-[12.5px] text-muted-foreground">{children}</p>
    </div>
  )
}

export function ProfileSettings({
  profile,
  roleLabel,
  children,
}: {
  profile: CurrentProfileData
  roleLabel: string
  children?: ReactNode
}) {
  const tabs = children
    ? ["Profile", "Account", "Membership"]
    : ["Profile", "Account"]
  const [tab, setTab] = useState("Profile")
  const displayName = profile.name
  const editLink = (
    <Button asChild size="sm" variant="outline" className="justify-self-start">
      <Link
        href={`/profile/${encodeURIComponent(profile.username)}/edit`}
        scroll={false}
      >
        <Pencil />
        Edit profile
      </Link>
    </Button>
  )
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  return (
    <Tabs.Root className="settings-view" value={tab} onValueChange={setTab}>
      <Tabs.List
        aria-label="Settings"
        className="settings-switch"
        style={{
          width: `min(100%, ${108 * tabs.length + 6}px)`,
          gridTemplateColumns: `repeat(${tabs.length}, minmax(0,1fr))`,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: `calc((100% - 6px) / ${tabs.length})`,
            transform: `translateX(${tabs.indexOf(tab) * 100}%)`,
          }}
        />
        {tabs.map((item) => (
          <Tabs.Trigger key={item} value={item}>
            {item}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="Profile" className="grid min-w-0 gap-4">
        <section className="settings-card">
          <Heading title="Your profile">
            How you appear in your Jim Fort workspace.
          </Heading>
          <div className="grid min-w-0 items-start gap-[22px] md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="flex min-w-0 items-center gap-3 rounded-[14px] border bg-[var(--surface-2)] px-3.5 py-5 md:flex-col md:text-center">
              <Avatar
                aria-hidden="true"
                className="size-18 shadow-[0_10px_24px_-12px_#2a6f9a80] ring-4 ring-card"
              >
                {profile.avatarUrl && (
                  <AvatarImage src={profile.avatarUrl} alt="" />
                )}
                <AvatarFallback className="workspace-avatar text-[22px]">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid max-w-full min-w-0">
                <strong
                  className="truncate text-sm font-semibold"
                  title={displayName}
                >
                  {displayName}
                </strong>
                <span className="text-xs text-muted-foreground">
                  {roleLabel} · Jim Fort
                </span>
              </div>
            </div>
            <div className="settings-fields">
              <label>
                Full name
                <Input value={profile.name} readOnly />
              </label>
              <label>
                Email
                <Input value={profile.email} type="email" readOnly />
              </label>
              <label className="col-span-full">
                Role
                <Input readOnly value={roleLabel} />
                <span className="text-xs font-medium text-muted-foreground">
                  Your role is managed by your gym.
                </span>
              </label>
            </div>
          </div>
          {editLink}
        </section>
        <section className="settings-card">
          <Heading title="Appearance">
            Changes apply immediately on this device.
          </Heading>
          <AppearanceSettings />
        </section>
      </Tabs.Content>
      <Tabs.Content value="Account">
        <section className="settings-card">
          <Heading title="Account details">
            Your contact number and sign-in details.
          </Heading>
          <div className="settings-fields">
            <label>
              Username
              <Input readOnly value={profile.username} />
            </label>
            <label>
              Phone
              <Input
                value={profile.phone ?? ""}
                placeholder="No phone number"
                readOnly
              />
            </label>
            <label>
              Profile created
              <Input readOnly value={formatDate(profile.createdAt)} />
            </label>
            <label>
              Last updated
              <Input readOnly value={formatDate(profile.updatedAt)} />
            </label>
          </div>
          {editLink}
        </section>
      </Tabs.Content>
      {children && <Tabs.Content value="Membership">{children}</Tabs.Content>}
    </Tabs.Root>
  )
}
