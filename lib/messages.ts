import type { Role } from "@/lib/routes"

/** Members and trainers can message each other once a PT is assigned. */
export type MessagingRole = Extract<Role, "pt" | "member">

export const MESSAGE_MAX_LENGTH = 2000

/** Fired on window when this tab reads or sends messages. */
export const MESSAGES_CHANGED_EVENT = "jf:messages-changed"

export type ChatMessage = {
  id: string
  member_id: string
  pt_id: string
  sender_id: string
  body: string
  created_at: string
  read_at: string | null
}

export type MessageContact = {
  partner_id: string
  partner_name: string | null
  partner_avatar_url: string | null
  can_send: boolean
  last_body: string | null
  last_sender_id: string | null
  last_at: string | null
  unread_count: number
}

export function isMessagingRole(role: Role): role is MessagingRole {
  return role === "pt" || role === "member"
}

/** The column that holds the signed-in user's id on a message row. */
export function ownColumn(role: MessagingRole) {
  return role === "pt" ? "pt_id" : "member_id"
}

export function partnerIdOf(message: ChatMessage, role: MessagingRole) {
  return role === "pt" ? message.member_id : message.pt_id
}

export function notifyMessagesChanged() {
  window.dispatchEvent(new Event(MESSAGES_CHANGED_EVENT))
}
