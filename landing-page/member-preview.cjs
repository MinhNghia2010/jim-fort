// Adapt the app's server pages only in the static demo bundle. Keep the
// presentation and derived values, replacing each loader with fixture props.
const fs = require("node:fs");
const loaders = {
  MemberOverviewPage: [
    "subscriptionsResult, sessionsResult, paymentsResult, feedbackResult",
    "const subscriptions =",
  ],
  MemberFeedbackPage: ["facilitiesResult, feedbackResult", "const facilities ="],
  MemberSubscriptionsPage: ["data, error", "const subscriptions ="],
  MemberMembershipsPage: [
    "packagesResult, activeSubscriptionsResult, memberSubscriptionsResult",
    "const packages =",
  ],
  MemberPaymentsPage: ["data, error", "const payments ="],
  MemberTrainersPage: ["data, error", "const trainers ="],
  MemberTrainerDetailPage: [
    "trainerId, trainerResult, sessionsResult, assignmentsResult",
    "const trainer =",
  ],
  MemberScheduleSessionPage: [
    "sessionResult, feedbackResult",
    "const session =",
  ],
  MemberSubscriptionDetailPage: [
    "subscription, assignments, error, replacementSubscriptions = [], pts = [], preference = null",
    "const pendingAssignment =",
  ],
  MemberPaymentDetailPage: [
    'payment, paymentId, backHref = "/payments", viewerLabel = "Member", canOpenSubscription = true',
    "if (!payment)",
  ],
};
module.exports = function memberPreview(b) {
  b.onLoad({ filter: /\/screens\/member\/.*Page\.tsx$/ }, ({ path }) => {
    const name = require("node:path").basename(path, ".tsx");
    if (!loaders[name]) return;
    const [props, marker] = loaders[name];
    const src = fs.readFileSync(path, "utf8");
    const start = src.indexOf("export async function " + name + "(");
    const end = src.indexOf(marker, start);
    if (start < 0 || end < 0)
      throw Error("Review the sample data adapter for " + name);
    const contents =
      src.slice(0, start) +
      "export function " +
      name +
      "({" +
      props +
      "}) {\n  " +
      src
        .slice(end)
        .replace(
          /const canCancel =[\s\S]*?\n\n  return \(/,
          "const canCancel = false\n\n  return (",
        );
    return { loader: "tsx", contents };
  });
  b.onResolve({ filter: /^@\/lib\/supabase\/client$/ }, ({ importer }) => {
    if (importer.endsWith("/MessagesWorkspace.tsx") || importer.endsWith("/SenderBrief.tsx"))
      return { path: require.resolve("./sample-chat.ts") };
  });
  b.onLoad({ filter: /\/MessagesWorkspace\.tsx$/ }, ({ path }) => ({
    loader: "tsx",
    contents: fs
      .readFileSync(path, "utf8")
      .replace("window.history.replaceState(", "window.navigate(")
      .replace(/window.navigate\(\s*null,\s*"",/, "window.navigate("),
  }));
};
