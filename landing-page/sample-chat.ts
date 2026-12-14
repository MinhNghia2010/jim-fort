// In-memory transport for MessagesWorkspace. Nothing is sent or persisted.
export const coaches = ["Sam Chen", "Aria Park", "Jo Kim", "Leo Tran"].map(
  (full_name, i) => ({
    pt_id: "coach-" + i,
    facility_id: i < 2 ? "central" : "riverside",
    gym_facilities: { name: i < 2 ? "Jim Fort Central" : "Jim Fort Riverside" },
    users: { full_name, phone: "202-555-012" + i, avatar_url: null },
  }),
);
const threads = [
  [
    "Ready for our next strength session?",
    "Yes! Can we work on my squat form?",
    "Absolutely. Meet me by the racks after your warm-up.",
  ],
  [
    "Thanks for the mobility session!",
    "Glad it helped. I’ll bring the resistance bands next time.",
  ],
].map((lines, i) =>
  lines.map((body, j) => ({
    id: i + "-" + j,
    member_id: "avery",
    pt_id: coaches[i].pt_id,
    sender_id: (lines.length - j) % 2 ? coaches[i].pt_id : "avery",
    body,
    created_at: new Date(
      Date.now() - (i * 1440 + 40 - j * 12) * 60000,
    ).toISOString(),
    read_at: null,
  })),
);
export const contacts = threads.map((thread) => {
  const last = thread.at(-1);
  return {
    partner_id: last.pt_id,
    partner_name: coaches.find((c) => c.pt_id === last.pt_id).users.full_name,
    partner_avatar_url: null,
    can_send: true,
    last_body: last.body,
    last_at: last.created_at,
    last_sender_id: last.sender_id,
    unread_count: 0,
  };
});
export const chatSessions = [];
export function createClient() {
  return {
    channel() {
      return {
        on() {
          return this;
        },
        subscribe() {
          return this;
        },
      };
    },
    removeChannel() {},
    from(table) {
      let rows = table === "users"
        ? coaches.map(c => ({ id: c.pt_id, phone: c.users.phone }))
        : table === "membership_pt_sessions" ? chatSessions : threads.flat();
      return {
        select() {
          return this;
        },
        order() {
          return this;
        },
        eq(key, value) {
          rows = rows.filter((row) => row[key] === value);
          return this;
        },
        lte(key, value) {
          rows = rows.filter(row => row[key] <= value);
          return this;
        },
        limit(n) {
          return { data: rows.slice().reverse().slice(0, n), count: rows.length };
        },
      };
    },
    async rpc(method, args) {
      if (method === "get_message_contacts") return { data: contacts };
      if (method !== "send_pt_member_message") return {};
      const i = contacts.findIndex((c) => c.partner_id === args.p_partner_id);
      const data = {
        id: "local-" + Date.now(),
        member_id: "avery",
        pt_id: args.p_partner_id,
        sender_id: "avery",
        body: args.p_body,
        created_at: new Date().toISOString(),
        read_at: null,
      };
      threads[i].push(data);
      contacts[i] = {
        ...contacts[i],
        last_at: data.created_at,
        last_body: data.body,
        last_sender_id: "avery",
      };
      return { data };
    },
  };
}
