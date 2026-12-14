import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { MemberAcceptedPtCard } from "./MemberAcceptedPtCard"
import { MemberCancelSubscriptionCard } from "./MemberCancelSubscriptionCard"
import { MemberPaymentSummaryCard } from "./MemberPaymentSummaryCard"
import { MemberPtAssignmentDecisionCard } from "./MemberPtAssignmentDecisionCard"
import { MemberPtPreferenceCard } from "./MemberPtPreferenceCard"
import { MemberSubscriptionCheckoutSection } from "./MemberSubscriptionCheckoutSection"
import { VnpaySandboxCheckout } from "./VnpaySandboxCheckout"
import { MemberSubscriptionStatusCard } from "./MemberSubscriptionStatusCard"
import { getMemberSubscriptionDetailData } from "@/lib/features/member/subscriptions/detail-data"

type Props = {
  subscriptionId: string
}

export async function MemberSubscriptionDetailPage({ subscriptionId }: Props) {
  const {
    assignments,
    error,
    preference,
    pts,
    replacementSubscriptions,
    subscription,
  } = await getMemberSubscriptionDetailData(subscriptionId)
  const pendingAssignment = assignments.find(
    (assignment) => assignment.status === "pending_member_decision"
  )
  const acceptedAssignment = assignments.find(
    (assignment) => assignment.status === "accepted"
  )
  const isPendingPayment = subscription?.status === "pending_payment"
  const isPtSubscription = Boolean(subscription?.has_pt_snapshot)
  const isPtSetupPending = subscription?.status === "pending_pt_setup"
  const showCheckout = Boolean(
    subscription &&
    isPendingPayment &&
    (!isPtSubscription || acceptedAssignment)
  )
  const showPtWorkflow = Boolean(
    subscription && isPtSubscription && isPtSetupPending
  )
  const showPreferenceForm = Boolean(showPtWorkflow && !pendingAssignment)
  return (
    <PageShell
      title={subscription?.membership_packages?.name ?? "Subscription"}
      description={
        subscription?.gym_facilities?.name ?? "Review your membership plan."
      }
      parents={[{ label: "Subscriptions", href: "/subscriptions" }]}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Subscription could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {subscription ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          {showCheckout ? (
            <>
              <MemberSubscriptionCheckoutSection
                replacementSubscriptions={replacementSubscriptions}
                subscription={subscription}
              />
              <VnpaySandboxCheckout subscription={subscription} />
            </>
          ) : (
            <>
              <div className="grid min-w-0 gap-4">
                <MemberSubscriptionStatusCard subscription={subscription} />

                {showPreferenceForm ? (
                  <MemberPtPreferenceCard
                    preference={preference}
                    pts={pts}
                    subscription={subscription}
                  />
                ) : null}

                {showPtWorkflow && pendingAssignment ? (
                  <MemberPtAssignmentDecisionCard
                    assignment={pendingAssignment}
                    subscription={subscription}
                  />
                ) : acceptedAssignment ? (
                  <MemberAcceptedPtCard assignment={acceptedAssignment} />
                ) : null}
              </div>

              <div className="grid min-w-0 content-start gap-4">
                <MemberPaymentSummaryCard subscription={subscription} />

                {subscription.status === "pending_pt_setup" ? (
                  <MemberCancelSubscriptionCard subscription={subscription} />
                ) : null}
              </div>
            </>
          )}
        </div>
      ) : null}
    </PageShell>
  )
}
