"use client"

import { useActionState, useState, type ReactNode } from "react"
import { Tabs } from "radix-ui"
import { toast } from "sonner"

import type { CurrentProfileData } from "@/app/(main)/profile/[username]/data"
import { updateCurrentProfile } from "@/app/(main)/profile/actions"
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
  const [saved, setSaved] = useState({
    name: profile.name,
    phone: profile.phone ?? "",
  })
  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone ?? "")
  const displayName = name.trim() || saved.name
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  const dirty = name !== saved.name || phone !== saved.phone
  const [error, save, pending] = useActionState(
    async (_previous: string, form: FormData) => {
      const result = await updateCurrentProfile({}, form)
      if (result.error) return result.error
      setSaved({ name: name.trim(), phone: phone.trim() })
      setName(name.trim())
      setPhone(phone.trim())
      toast.success("Profile updated")
      return ""
    },
    ""
  )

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
      <form
        hidden={tab === "Membership" && !dirty}
        action={save}
        className="grid min-w-0 gap-4"
      >
        {/* Submit both values even when their tab is unmounted. */}
        <input type="hidden" name="fullName" value={name} />
        <input type="hidden" name="phone" value={phone} />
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
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                    readOnly={pending}
                  />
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  autoComplete="tel"
                  placeholder="Add a phone number"
                  readOnly={pending}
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
          </section>
        </Tabs.Content>
        {dirty && (
          <div
            className="sticky bottom-24 z-10 flex flex-wrap items-center justify-end gap-2 rounded-card bg-card p-3 shadow-pop md:bottom-4"
            aria-busy={pending}
          >
            {error && (
              <p role="alert" className="mr-auto text-sm text-destructive">
                {error}
              </p>
            )}
            {!name.trim() && (
              <p role="alert" className="mr-auto text-sm text-destructive">
                Enter your full name on the Profile tab.
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setName(saved.name)
                setPhone(saved.phone)
              }}
            >
              Discard
            </Button>
            <Button type="submit" disabled={pending || !name.trim()}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </form>
      {children && <Tabs.Content value="Membership">{children}</Tabs.Content>}
    </Tabs.Root>
  )
}
