import { TODAY, addDays, monthEnd, mondayOf } from "./field-types";
import type { FilterField, QuickRange } from "./lead-filters";
import { LEAD_EMAILS, type Lead } from "./data";
import { type FollowUp, addedOf, platformOf, remarkOf } from "./lead-meta";
import type { StatusDef } from "./status-config";
import type { Member, RoleDef } from "./team";

/** A built-in filter is written like a client's own field: what can be picked, and what a lead has. So all filters look and work the same. */
export interface BuiltinFilter { field: FilterField; read: (lead: Lead) => string }

type Item = [value: string, label: string, dot?: string];
const lookOf = (items: Item[]) => Object.fromEntries(items.map(([v, label, dot]) => [v, { label, dot }]));
/** tick one or more of a fixed list; every lead has one of them */
const oneOf = (id: string, label: string, items: Item[], read: BuiltinFilter["read"], more: Partial<FilterField> = {}): BuiltinFilter =>
  ({ field: { id, label, type: "dropdown", options: items.map(([v]) => v), look: lookOf(items), always: true, ...more }, read });
const yesNo = (id: string, label: string, yes: string, no: string, has: (lead: Lead) => boolean): BuiltinFilter =>
  ({ field: { id, label, type: "toggle", look: lookOf([["Yes", yes], ["No", no]]) }, read: (l) => (has(l) ? "Yes" : "No") });
const same = (list: string[]): Item[] => [...new Set(list)].map((x) => [x, x]);

/** days since the last activity, from "Today, 04:12 pm", "Yesterday, …", "17 Dec, …" (demo "today" = 20 Dec) */
const idleDays = (activity: string) => (/^(Today|Just now)/.test(activity) ? 0 : activity.startsWith("Yesterday") ? 1 : ((m) => (m ? 20 - Number(m[1]) : 30))(/^(\d+) Dec/.exec(activity)));
/** the day a lead came in: "20 Dec, 10:42 AM" → "2026-12-20" (demo data is all December 2026) */
const addedDay = (id: string) => { const m = /^(\d+) Dec/.exec(addedOf(id).at); return m ? `2026-12-${m[1].padStart(2, "0")}` : TODAY; };
const PAST: QuickRange[] = (() => {
  const mon = mondayOf(TODAY), first = `${TODAY.slice(0, 7)}-01`, before = addDays(first, -1), day = addDays(TODAY, -1);
  return [
    { label: "Today", from: TODAY, to: TODAY }, { label: "Yesterday", from: day, to: day },
    { label: "This week", from: mon, to: addDays(mon, 6) }, { label: "Last week", from: addDays(mon, -7), to: addDays(mon, -1) },
    { label: "This month", from: first, to: monthEnd(first) }, { label: "Last month", from: `${before.slice(0, 7)}-01`, to: before },
  ];
})();

export function builtinFilters({ statuses, roles, members, owners, campaigns, next }: {
  statuses: StatusDef[]; roles: RoleDef[]; members: Member[]; owners: string[]; campaigns: string[]; next: Record<string, FollowUp>;
}): Record<string, BuiltinFilter> {
  const NOBODY = "Unassigned";
  const person = (l: Lead) => members.find((m) => m.name === l.owner);
  const team = members.filter((m) => m.roleId !== "admin");
  const all = [
    oneOf("status", "Status", statuses.filter((s) => s.active).map((s): Item => [s.id, s.name, s.color]), (l) => l.status, { look: lookOf(statuses.map((s): Item => [s.id, s.name, s.color])) }),
    oneOf("campaign", "Campaign", same(campaigns), (l) => l.campaign.replace(/^→ /, "")),
    oneOf("assigned", "Assigned", same([NOBODY, ...owners]), (l) => l.owner ?? NOBODY),
    { field: { id: "added", label: "Added", type: "date" as const, quick: PAST, always: true }, read: (l: Lead) => addedDay(l.id) },
    oneOf("followup", "Follow-up", [["overdue", "Overdue", "#dc2626"], ["today", "Today", "#d97706"], ["upcoming", "Upcoming", "#2563eb"], ["none", "No follow-up", "#94a3b8"]],
      (l) => { const n = next[l.id]; return !n ? "none" : n.overdue ? "overdue" : n.today ? "today" : "upcoming"; }),
    oneOf("activity", "Activity", [["today", "Today"], ["recent", "Last 3 days"], ["idle3", "No activity 3+ days"], ["idle7", "No activity 7+ days"]],
      (l) => { const d = idleDays(l.activity); return [d === 0 && "today", d <= 3 && "recent", d >= 3 && "idle3", d >= 7 && "idle7"].filter(Boolean).join("\n"); },
      { type: "checkbox", single: true }),
    oneOf("calls", "Calls", [["0", "Never called"], ["1-2", "1–2 calls"], ["3+", "3 or more"]], (l) => (l.recordings === 0 ? "0" : l.recordings <= 2 ? "1-2" : "3+")),
    yesNo("recording", "Recording", "Has recording", "No recording", (l) => l.recordings > 0),
    { field: { id: "remark", label: "Last remark", type: "longtext" as const, always: true }, read: remarkOf },
    oneOf("team", "Team", same([NOBODY, ...team.map((m) => m.team).filter((t) => t && t !== "—")]), (l) => (l.owner ? person(l)?.team ?? "" : NOBODY)),
    oneOf("branch", "Branch", same([NOBODY, ...team.map((m) => m.branch).filter((b) => b && b !== "All")]), (l) => (l.owner ? person(l)?.branch ?? "" : NOBODY)),
    oneOf("role", "Role", [["unassigned", NOBODY], ...roles.filter((r) => !r.locked).map((r): Item => [r.id, r.name, r.color])], (l) => (l.owner ? person(l)?.roleId ?? "" : "unassigned")),
    oneOf("platform", "Platform", [["Facebook", "Facebook", "#1877f2"], ["Instagram", "Instagram", "#db2777"], ["Other", "Other", "#94a3b8"]], platformOf),
    yesNo("email", "Email", "Has email", "No email", (l) => !!LEAD_EMAILS[l.id]),
  ];
  return Object.fromEntries(all.map((x) => [x.field.id, x]));
}
