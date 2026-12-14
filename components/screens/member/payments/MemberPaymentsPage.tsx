import { ReceiptText } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import {
  MemberPaymentsTable,
  type MemberPaymentTableRow,
} from "@/components/screens/member/payments/MemberPaymentsTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"
import { createClient } from "@/lib/supabase/server"

export async function MemberPaymentsPage() {
  const supabase = await createClient()
  const { data, error } = await fetchAllPages(
    supabase
      .from("membership_payments")
      .select("id,amount,method,status,paid_at,created_at,subscription_id")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
  )

  const payments = (data ?? []) as unknown as MemberPaymentTableRow[]
  return (
    <PageShell
      title="Payments"
      description="Find payment records for your memberships."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Payments could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {payments.length ? (
        <MemberPaymentsTable payments={payments} />
      ) : !error ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ReceiptText />
            </EmptyMedia>
            <EmptyTitle>No payments yet</EmptyTitle>
            <EmptyDescription>
              Payments appear here after checkout.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
    </PageShell>
  )
}
