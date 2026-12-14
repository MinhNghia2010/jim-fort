import {
  getScheduleMonthSessions,
  parseScheduleMonth,
} from "@/lib/features/shared/schedule/utils";
import { MemberFeedbackPage } from "@/components/screens/member/feedback/MemberFeedbackPage";
import { MemberOverviewPage } from "@/components/screens/member/overview/MemberOverviewPage";
import { MemberScheduleView } from "@/components/screens/member/schedule/MemberScheduleView";
import { MemberScheduleSessionPage } from "@/components/screens/member/schedule/MemberScheduleSessionPage";
import { MemberSubscriptionsPage } from "@/components/screens/member/subscriptions/MemberSubscriptionsPage";
import { MemberSubscriptionDetailPage } from "@/components/screens/member/subscriptions/MemberSubscriptionDetailPage";
import { MemberMembershipsPage } from "@/components/screens/member/memberships/MemberMembershipsPage";
import { MemberPaymentsPage } from "@/components/screens/member/payments/MemberPaymentsPage";
import { MemberPaymentDetailPage } from "@/components/screens/member/payments/MemberPaymentDetailPage";
import { MemberTrainersPage } from "@/components/screens/member/trainers/MemberTrainersPage";
import { MemberTrainerDetailPage } from "@/components/screens/member/trainers/MemberTrainerDetailPage";
import { MessagesWorkspace } from "@/components/screens/shared/messages/MessagesWorkspace";
import { PageShell } from "@/components/PageShell";
import { coaches, contacts, chatSessions } from "./sample-chat";

export const member = {
  role: "member",
  username: "avery",
  name: "Avery Lee",
  id: "avery",
  initials: "AL",
  email: "avery@example.com",
};
const result = (data) => ({ data, error: null });
const date = (offset, hour = 10) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};
const packages = ["All access", "Strength", "Studio", "Personal training"].map(
  (name, i) => ({
    id: "plan-" + i,
    name,
    price: [80, 60, 40, 160][i],
    has_pt: i === 3,
    duration_days: 30,
    session_count: i === 3 ? 12 : null,
    description: [
      "Full access to every training room.",
      "Free weights, machines and cardio.",
      "Group classes and studio access.",
      "Twelve one-on-one sessions with a trainer.",
    ][i],
    gym_facilities: coaches[i === 2 ? 2 : 0].gym_facilities,
  }),
);
const subscriptions = [3, 0, 2, 0].map((index, i) => {
  const plan = packages[index];
  const day = [-12, -18, -55, -66][i];
  return {
    id: "sub-" + i,
    package_id: plan.id,
    membership_packages: plan,
    gym_facilities: plan.gym_facilities,
    created_at: date(day),
    activated_at: date(day),
    expires_at: date(day + 30),
    status: i < 2 ? "active" : "expired",
    base_price: plan.price,
    final_price: plan.price,
    discount_amount: 0,
    has_pt_snapshot: plan.has_pt,
    session_count_snapshot: plan.session_count,
    duration_days_snapshot: 30,
  };
});
const payments = subscriptions.map((s, i) => ({
  id: "payment-" + i,
  subscription_id: s.id,
  amount: s.final_price,
  method: i === 2 ? "cash" : "card",
  status: "paid",
  created_at: s.created_at,
  paid_at: s.created_at,
}));
const sessions = [-11, -9, -7, -4, -2, 1, 3, 5, 8, 10, 13, 16].map(
  (day, i) => ({
    id: "session-" + i,
    subscription_id: "sub-0",
    session_number: i + 1,
    starts_at: date(day),
    ends_at: date(day, 11),
    status: day < 0 ? "completed" : "scheduled",
    users: coaches[0].users,
    membership_subscriptions: subscriptions[0],
  }),
);
chatSessions.push(...sessions.map(session => ({
  ...session, member_id: member.id, pt_id: coaches[0].pt_id,
})));
const assignments = [
  {
    id: "assignment",
    status: "accepted",
    schedule_starts_on: date(-11),
    schedule_note: "Strength and mobility · 60 minutes",
    users: coaches[0].users,
    pt_id: coaches[0].pt_id,
  },
];
const feedbacks = sessions.slice(0, 5).map((s) => ({
  session_id: s.id,
  status: "read",
  rating: 5,
  sent_at: s.ends_at,
  users: s.users,
  feedback:
    "Good control throughout the session. Keep the same tempo next time.",
}));
const facilityFeedback = [
  ["Studio lighting", "The new lights make evening classes much easier to follow.", -3],
  ["Bike rack", "Could we add another bike rack near the entrance?", -36],
  ["Training room", "The new benches are a great addition.", -42],
  ["Water station", "The refill station by the lockers is leaking.", -98],
].map(([subject, message, day], i) => ({
  id: "feedback-" + i,
  facility_id: coaches[0].facility_id,
  subject,
  message,
  created_at: date(day),
  status: "pending",
  rating: null,
  manager_response: null,
}));
export const memberScreens = {
  "/overview": (
    <MemberOverviewPage
      subscriptionsResult={result(subscriptions)}
      sessionsResult={result(sessions.slice(5, 8))}
      paymentsResult={result(payments)}
      feedbackResult={result(
        facilityFeedback.map(({ created_at }) => ({ created_at, count: 1 })),
      )}
    />
  ),
  "/schedule": <Schedule />,
  "/subscriptions": <MemberSubscriptionsPage data={subscriptions} />,
  "/memberships": (
    <MemberMembershipsPage
      packagesResult={result(packages)}
      memberSubscriptionsResult={result(subscriptions)}
    />
  ),
  "/payments": <MemberPaymentsPage data={payments} />,
  "/trainers": <MemberTrainersPage data={coaches} />,
  "/messages": <Messages />,
};
function Schedule() {
  const { year, monthIndex } = parseScheduleMonth(
    window.demoParams.get("month") || undefined,
  );
  return (
    <MemberScheduleView
      year={year}
      monthIndex={monthIndex}
      monthSessions={getScheduleMonthSessions(sessions, year, monthIndex)}
      hasSessions={sessions.length > 0}
      feedbacks={feedbacks}
    />
  );
}
function Messages() {
  return (
    <PageShell title="Messages" description="Chat with your personal trainers.">
      <MessagesWorkspace
        userId={member.id}
        role="member"
        initialContacts={contacts}
        loadError={null}
      />
    </PageShell>
  );
}
export const details = {
  "/feedback": (
    <MemberFeedbackPage
      facilitiesResult={result([coaches[0], coaches[2]])}
      feedbackResult={result(facilityFeedback)}
    />
  ),
};
for (const s of sessions)
  details["/schedule/sessions/" + s.id] = (
    <MemberScheduleSessionPage
      sessionResult={result(s)}
      feedbackResult={result(
        feedbacks.find((f) => f.session_id === s.id) ?? null,
      )}
    />
  );
for (const [i, c] of coaches.entries())
  details["/trainers/" + c.pt_id] = (
    <MemberTrainerDetailPage
      trainerId={c.pt_id}
      trainerResult={result(c)}
      sessionsResult={result(i === 0 ? sessions : [])}
      assignmentsResult={result(i < 2 ? assignments : [])}
    />
  );
for (const [i, s] of subscriptions.entries()) {
  details["/subscriptions/" + s.id] = (
    <MemberSubscriptionDetailPage
      subscription={s}
      assignments={i === 0 ? assignments : []}
    />
  );
  const p = payments[i];
  details["/payments/" + p.id] = (
    <MemberPaymentDetailPage
      paymentId={p.id}
      payment={{
        ...p,
        createdAt: p.created_at,
        paidAt: p.paid_at,
        payerName: member.name,
        payerPhone: "202-555-0100",
        subscription: {
          id: s.id,
          plan: s.membership_packages.name,
          facility: s.gym_facilities.name,
          finalPrice: s.final_price,
          status: s.status,
        },
      }}
    />
  );
}
