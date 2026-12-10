import { redirect } from "next/navigation"

import { PageShell } from "@/components/PageShell"
import { MessagesWorkspace } from "@/components/screens/shared/messages/MessagesWorkspace"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { isMessagingRole, type MessageContact } from "@/lib/messages"
import { createClient } from "@/lib/supabase/server"

/** Errors meaning the messages migration has not been applied yet. */
const MISSING_SETUP_CODES = new Set(["PGRST202", "42883", "42P01"])

export async function MessagesPage() {
  const user = await getAuthenticatedUser()

  if (!isMessagingRole(user.role)) {
    redirect("/unauthorized")
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc("get_message_contacts")
  const contacts = (data ?? []) as unknown as MessageContact[]
  const loadError = error
    ? MISSING_SETUP_CODES.has(error.code ?? "")
      ? "Messaging isn’t set up on this server yet. Apply the latest Supabase migration, then reload."
      : error.message
    : null

  return (
    <PageShell
      title="Messages"
      description={
        user.role === "pt"
          ? "Chat with the members you train."
          : "Chat with your personal trainers."
      }
    >
      <MessagesWorkspace
        key={user.id}
        userId={user.id}
        role={user.role}
        initialContacts={contacts}
        loadError={loadError}
      />
    </PageShell>
  )
}
