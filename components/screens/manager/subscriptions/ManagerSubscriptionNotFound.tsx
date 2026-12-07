import Link from "next/link"
import { SearchX } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type ManagerSubscriptionNotFoundProps = {
  errorMessage?: string
  subscriptionId: string
}

export function ManagerSubscriptionNotFound({
  errorMessage,
  subscriptionId,
}: ManagerSubscriptionNotFoundProps) {
  return (
    <PageShell
      backHref="/subscriptions"
      backLabel="Subscriptions"
      title="Subscription not found"
      description="Return to the directory to find a subscription."
    >
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Subscription could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchX className="size-5 text-muted-foreground" />
            Requested record
          </CardTitle>
          <CardDescription>
            <span className="font-mono wrap-anywhere text-foreground">
              {subscriptionId}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/subscriptions">Return to subscriptions</Link>
          </Button>
        </CardContent>
      </Card>
    </PageShell>
  )
}
