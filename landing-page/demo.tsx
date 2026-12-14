import { member, memberScreens, details } from "./landing-page/member";
import { createRoot } from "react-dom/client";
import React, { useState } from "react";
import { ThemeProvider } from "next-themes";
import { Bell } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppDock } from "@/components/AppDock";
import { AppTopNav } from "@/components/AppTopNav";
import { CommandPalette } from "@/components/CommandPalette";
import { WorkspaceProvider } from "@/components/WorkspaceContext";
import { OwnerOverviewPage } from "@/components/screens/owner/overview/OwnerOverviewPage";
import { OwnerRevenueClientContent } from "@/components/screens/owner/revenue/OwnerRevenueClientContent";
import { OwnerMembersClientContent } from "@/components/screens/owner/members/OwnerMembersClientContent";
import { OwnerMembershipsClientContent } from "@/components/screens/owner/memberships/OwnerMembershipsClientContent";
import { OwnerFacilityPage } from "@/components/screens/owner/facility/OwnerFacilityPage";
import { EquipmentOverviewCard } from "@/components/screens/owner/overview/EquipmentOverviewCard";
import { MembershipTypesCard } from "@/components/screens/owner/overview/MembershipTypesCard";
import { FacilityDistributionCard } from "@/components/screens/owner/overview/FacilityDistributionCard";
import { FiveMonthBarChart } from "@/components/FiveMonthBarChart";
import { membershipColorClasses, roomColorClasses } from "@/lib/owner-overview";

const owner = {
  id: "sample",
  username: "alex",
  name: "Alex Morgan",
  role: "owner",
  initials: "AM",
  email: "alex@example.com",
};
const series = (values) =>
  values.map((value, i) => ({
    month: ["Jan", "Feb", "Mar", "Apr", "May"][i],
    monthKey: "2026-0" + (i + 1),
    value,
  }));
const revenueByMonth = series([28410, 35500, 46250, 39410, 42680]);
const membersByMonth = series([37, 58, 46, 68, 85]);
const membershipTypes = ["All access", "Strength", "Studio"].map(
  (label, i) => ({
    label,
    count: [350, 210, 140][i],
    percentage: [50, 30, 20][i],
    ...membershipColorClasses[i],
  }),
);
const equipmentRooms = ["Strength", "Cardio", "Studio", "Cycling"];
const equipmentStatusCounts = [
  "active",
  "maintenance",
  "broken",
  "retired",
].map((status, i) => ({ status, count: [84, 10, 4, 2][i] }));
const facilityDistribution = equipmentRooms.map((label, i) => ({
  label,
  code: label.slice(0, 2).toUpperCase(),
  percentage: [42, 27, 19, 12][i],
  colorClass: roomColorClasses[i],
}));
const members = [
  "Avery Lee",
  "Kai Jones",
  "Maya Patel",
  "Sam Chen",
  "Jo Kim",
  "Aria Park",
  "Noah Tran",
  "Linh Nguyen",
].map((name, i) => ({
  id: String(i),
  name,
  phone: "202-555-010" + i,
  avatarUrl: null,
  plan: membershipTypes[i % 3].label,
  joinedAt: "2026-05-" + (28 - i),
  status: i === 3 ? "expired" : i === 6 ? "cancelled" : "active",
  sessions: 12 + i,
  revenue: [80, 60, 40][i % 3],
}));
const rows = members.map(({ id, name, phone, plan, joinedAt, revenue }) => ({
  id,
  type: "Membership subscription",
  memberId: id,
  memberName: name,
  memberPhone: phone,
  packageName: plan,
  subscriptionStatus: "active",
  methodLabel: Number(id) % 2 ? "Card" : "Cash",
  paidAt: joinedAt,
  paidAtLabel: "May " + joinedAt.slice(-2) + ", 2026",
  paidDateKey: joinedAt,
  amount: revenue,
  amountLabel: "$" + revenue,
}));
const facilities = ["Central", "Riverside", "West End"].map((name, i) => ({
  id: String(i + 1),
  name: "Jim Fort " + name,
  address: ["18 Market Street", "5 River Road", "24 West Avenue"][i],
  phone: "202-555-011" + i,
  roomCount: [2, 1, 1][i],
  equipmentCount: [55, 25, 20][i],
  activeStaffCount: 8 - i,
  activeMemberCount: [350, 210, 140][i],
}));
const planMonth = new Date().toISOString().slice(0, 7);
const plans = [
  ["All access", 0, 80, "1 month", 190, "Unlimited room access"],
  ["Strength", 1, 60, "8 sessions", 95, "One-on-one strength coaching"],
  ["Studio", 2, 40, "1 month", 65, "Group classes and cycling"],
  ["All access", 1, 80, "1 month", 115, "Unlimited room access"],
  ["Strength", 0, 60, "8 sessions", 85, "Strength coaching with a trainer"],
  ["All access", 2, 80, "1 month", 45, "Unlimited room access"],
  ["Studio", 0, 40, "1 month", 75, "Studio and group classes"],
  ["Strength", 2, 60, "8 sessions", 30, "Personal training sessions"],
  ["Weekend pass", 1, 25, "2 days", 0, "Weekend access", "inactive"],
  ["Summer studio", 0, 100, "3 months", 0, "Seasonal classes", "archived"],
].map(([name, site, price, termLabel, activeMembers, description, status = "active"], i) => ({
  id: String(i + 1),
  facilityId: facilities[site].id,
  facilityName: facilities[site].name,
  name,
  description,
  priceLabel: "$" + price,
  termLabel,
  hasPt: name === "Strength",
  status,
  features: name === "All access" ? equipmentRooms : [name],
  activeMembers,
  revenueLabel: "$" + (activeMembers * price).toLocaleString("en-US"),
  color: membershipTypes[i % 3].color,
  monthlyStats: [{
    monthKey: planMonth,
    activeMembers,
    paymentCount: activeMembers - (i === 0 ? 44 : 0),
    revenue: (activeMembers - (i === 0 ? 44 : 0)) * price,
  }],
}));
const ownerScreens = {
  "/overview": (
    <OwnerOverviewPage
      {...{
        totalRevenue: 192250,
        revenueGrowth: 14.2,
        periodLabel: "Jan – May 2026",
        totalMembers: 700,
        memberGrowth: 8.2,
        monthlyRevenue: 42680,
        monthlyRevenueGrowth: 8.3,
        revenueByMonth,
        membersByMonth,
        facilityDistribution,
        membershipTypes,
        totalActiveMemberships: 700,
        equipmentRooms,
        equipmentStatusCounts,
      }}
    />
  ),
  "/revenue": (
    <OwnerRevenueClientContent
      rows={rows}
      todayKey="2026-05-28"
    />
  ),
  "/members": <OwnerMembersClientContent members={members} />,
  "/memberships": (
    <OwnerMembershipsClientContent
      plans={plans}
      canManage={false}
      facilityLabel="All facilities"
      facilityFilterOptions={[{ value: "all", label: "All facilities" }, ...facilities.map(f => ({value: f.id, label: f.name}))]}
      monthlySummaries={[{
        monthKey: planMonth,
        monthLabel: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
        activeMembers: 700, ptMembers: 210, nonPtMembers: 490,
        ptActivations: 25, nonPtActivations: 60, activations: 85,
        revenue: 42680, paymentCount: 656,
      }]}
      activeMembers={700}
      ptMembers={210}
      nonPtMembers={490}
      activeMembersDetail="Across all plans"
      revenueThisMonth="$42,680"
      revenueDetail="Membership payments"
    />
  ),
  "/facility": (
    <OwnerFacilityPage
      data={{
        facilities,
        totalRooms: 4,
        totalEquipment: 100,
        activeEquipment: 84,
        activeMembers: 700,
      }}
    />
  ),
};
const spots = {
  revenue: (
    <FiveMonthBarChart
      title="Revenue"
      metricLabel="Revenue"
      valueFormat="currency"
      description="last 5 months"
      data={revenueByMonth}
    />
  ),
  mix: <MembershipTypesCard memberships={membershipTypes} totalActive={700} />,
  members: (
    <FiveMonthBarChart
      title="New members"
      metricLabel="New members"
      description="last 5 months"
      data={membersByMonth}
    />
  ),
  rooms: (
    <FacilityDistributionCard
      title="Room usage"
      description="Share of active memberships"
      items={facilityDistribution}
      detailsHref="/facility"
    />
  ),
  equipment: (
    <EquipmentOverviewCard
      rooms={equipmentRooms}
      statusCounts={equipmentStatusCounts}
    />
  ),
};
const spot = spots[location.hash.slice(1)];
function send(data) {
  if (parent !== window) parent.postMessage(data, location.origin);
}
function Demo() {
  const [{ role, href }, setRoute] = useState({
    role: "owner",
    href: "/overview",
  });
  const previous = React.useRef([]);
  const [path, query] = href.split("?");
  const screens = role === "member" ? memberScreens : ownerScreens;
  const user = role === "member" ? member : owner;
  window.demoParams = React.useMemo(() => new URLSearchParams(query), [query]);
  React.useEffect(() => {
    const receive = (e) => {
      if (e.source !== parent || e.origin !== location.origin) return;
      const { step, workspace } = e.data || {};
      if (!Number.isInteger(step) || !["member", "owner"].includes(workspace))
        return;
      const next = Object.keys(
        workspace === "member" ? memberScreens : ownerScreens,
      )[step];
      if (next) {
        previous.current = [];
        setRoute({ role: workspace, href: next });
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("message", receive);
    send({ ready: true });
    return () => window.removeEventListener("message", receive);
  }, []);
  window.demoPath = path;
  React.useEffect(() => {
    const tab = document.querySelector(".nav-track [data-active=true]");
    const rail = tab?.parentElement?.parentElement;
    if (rail)
      rail.scrollLeft =
        tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2;
  }, [path, role]);
  window.demoBack = () =>
    window.navigate(previous.current.pop() ?? "/" + path.split("/")[1], true);
  window.navigate = (target, back = false) => {
    if (typeof target !== "string") return;
    if (target === "/" && path.split("/").length > 2) return window.demoBack();
    const next = target.split("?")[0];

    if (
      !Object.hasOwn(screens, next) &&
      !(role === "member" && Object.hasOwn(details, next))
    )
      return;
    if (!back && next !== path) {
      if (Object.hasOwn(details, next)) previous.current.push(href);
      else previous.current = [];
    }
    setRoute({ role, href: target });
    window.scrollTo(0, 0);
    send({
      page: Object.keys(screens).indexOf("/" + next.split("/")[1]),
      workspace: role,
    });
  };
  return (
    <ThemeProvider
      attribute="class"
      storageKey="tour-theme"
      defaultTheme="light"
      enableSystem={false}
    >
      <TooltipProvider>
        <AppDock
          role={role}
          username={user.username}
          signOutAction={async () => {}}
        />
        <div className="mx-auto flex min-h-svh w-full max-w-[1680px] min-w-0 flex-col px-4 pb-28 sm:px-6 md:pr-7 md:pb-10 md:pl-[6.5rem]">
          <AppTopNav
            key={role}
            user={user}
            actions={
              <>
                <CommandPalette role={role} username={user.username} />
                <button
                  aria-label="Notifications"
                  className="flex size-10 items-center justify-center rounded-full bg-card shadow-card"
                >
                  <Bell className="size-4" />
                </button>
              </>
            }
          />
          <main
            id="workspace-content"
            key={role + href}
            className="min-w-0 flex-1 focus:outline-none"
          >
            <WorkspaceProvider role={role}>
              {screens[path] ?? details[path]}
            </WorkspaceProvider>
          </main>
        </div>
      </TooltipProvider>
    </ThemeProvider>
  );
}
if (spot) {
  document.documentElement.className = "dark spot";
  window.navigate = () => send({ jump: 4 });
} else {
  for (const event of ["pointerdown", "keydown", "wheel"])
    document.addEventListener(event, () => send({ pause: true }), {
      passive: true,
    });
}
createRoot(document.getElementById("root")).render(spot || <Demo />);
