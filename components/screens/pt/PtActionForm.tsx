"use client"

import { useActionState, useEffect, useRef } from "react"
import { CircleAlert, Loader2 } from "lucide-react"
import { EditorCancel, useEditor } from "@/components/EditorPanel"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

type ActionState = {
  error?: string
}

type ServerAction = (
  state: ActionState,
  formData: FormData
) => Promise<ActionState>

export function PtActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Saving",
  successMessage = "Action completed",
}: {
  action: ServerAction
  children: React.ReactNode
  submitLabel: string
  pendingLabel?: string
  successMessage?: string
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const editor = useEditor()
  const wasPending = useRef(false)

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
      return
    }

    editor?.close()
    toast.success(successMessage)
  }, [editor, pending, state.error, successMessage])

  return (
    <form action={formAction} className="grid gap-5">
      {children}
      {state.error ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="editor-actions">
        <EditorCancel />
        <Button
          type="submit"
          size="lg"
          className="min-h-10 sm:justify-self-start"
          disabled={pending}
        >
          {pending ? (
            <>
              <Loader2 data-icon="inline-start" className="animate-spin" />
              {pendingLabel}
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  )
}
