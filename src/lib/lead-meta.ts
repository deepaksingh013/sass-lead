import { SAMPLE_LEADS, type Lead } from "./data";

/* Lead helpers shared by All Leads, the lead view drawer and search. Demo values stand in for real lead fields. */

/** Demo clock: "now" is 20 Dec 2026, 3:00 PM. */
export const NOW_TS = 20 * 1440 + 15 * 60;

export interface FollowUp {
  when: string; // "Today, 4:30 PM"
  ts: number; // minutes, for sorting
  day: number; // day of December (32 = 1 January)
  today?: boolean; // due later today
  tomorrow?: boolean;
  overdue?: boolean;
  lateHrs?: number; // how late, when overdue
}
const clock = (h: number, m: number) => `${h > 12 ? h - 12 : h || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
/** a follow-up on `day` December at h:m */
export function followUpAt(day: number, h: number, m = 0): FollowUp {
  const ts = day * 1440 + h * 60 + m;
  const name = day === 20 ? "Today" : day === 19 ? "Yesterday" : day === 21 ? "Tomorrow" : day <= 31 ? `${day} Dec` : new Date(2026, 11, day).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const overdue = ts < NOW_TS;
  return { when: `${name}, ${clock(h, m)}`, ts, day, overdue: overdue || undefined, today: (!overdue && day === 20) || undefined, tomorrow: day === 21 || undefined, lateHrs: overdue ? Math.round((NOW_TS - ts) / 60) : undefined };
}

const hashOf = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Next follow-up per lead (the real app reads this from the lead's follow-up). Sample leads get demo ones below. */
export const NEXT: Record<string, FollowUp> = {
  "ravi-kulkarni": followUpAt(20, 16, 30),
  "anita-rao": followUpAt(20, 18),
  "deepak-singh": followUpAt(26, 11),
  "pooja-shah": followUpAt(19, 18),
  "shreya-m": followUpAt(15, 11),
  "nikhil-bose": followUpAt(21, 11),
  "lata-menon": followUpAt(20, 19, 30),
};
/** demo: follow-ups for the generated sample leads, spread over the last week and the next one */
export function seedFollowUps(leads: { id: string; status: string }[]) {
  for (const l of leads) {
    if (NEXT[l.id]) continue;
    const h = hashOf(l.id);
    const wants = ["callback", "interested", "holding", "sitevisit", "visitdone"].includes(l.status) || (l.status === "pending" && h % 3 === 0);
    if (!wants) continue;
    const offset = [-6, -3, -2, -1, -1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5, 7][h % 16];
    const hour = 10 + ((h >> 4) % 9);
    NEXT[l.id] = followUpAt(20 + offset, hour, ((h >> 8) % 4) * 15);
  }
}
/** "3 hrs", "2 days" */
export const lateText = (hrs = 0) => (hrs < 1 ? "just now" : hrs < 24 ? `${hrs} hr${hrs > 1 ? "s" : ""}` : `${Math.floor(hrs / 24)} day${hrs >= 48 ? "s" : ""}`);

/** Demo date & time each lead was added (the real app stores created_at). */
export const ADDED_ON: Record<string, { at: string; day: "today" | "yesterday" | "week" | "older" }> = {
  "ravi-kulkarni": { at: "20 Dec, 10:42 AM", day: "today" },
  "anita-rao": { at: "20 Dec, 10:42 AM", day: "today" },
  "deepak-singh": { at: "19 Dec, 06:15 PM", day: "yesterday" },
  "kavya-n": { at: "19 Dec, 11:30 AM", day: "yesterday" },
  "mohit-gupta": { at: "20 Dec, 10:12 AM", day: "today" },
  "pooja-shah": { at: "17 Dec, 09:02 AM", day: "week" },
  "irfan-ali": { at: "12 Dec, 04:20 PM", day: "older" },
  "shreya-m": { at: "16 Dec, 02:45 PM", day: "week" },
  "nikhil-bose": { at: "15 Dec, 05:10 PM", day: "week" },
  "lata-menon": { at: "10 Dec, 12:05 PM", day: "older" },
};
export const addedOf = (id: string) => {
  if (ADDED_ON[id]) return ADDED_ON[id];
  const m = /^s-(\d+)$/.exec(id);
  if (!m) return { at: "Just now", day: "today" as const };
  const i = Number(m[1]); const d = Math.max(1, 19 - Math.floor(i / 12)); const h = 9 + ((i * 3) % 10);
  return { at: `${d} Dec, ${String(h > 12 ? h - 12 : h).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`, day: (d >= 19 ? "yesterday" : d >= 14 ? "week" : "older") as "yesterday" | "week" | "older" };
};

export const REMARKS = [
  "Interested in 2BHK east facing. Wants covered parking and will discuss with family, call back after salary on the 1st. Prefers a Saturday site visit.",
  "Busy, call later", "Asked for brochure on WhatsApp", "Switched off twice, try evening",
  "Comparing with another project in Thane; price is the main concern, wants the best floor rise offer before deciding.",
  "Will visit Sunday with parents", "Not picking up", "Loan pre-approved, ready to book if the 14th floor unit is still available next week.",
];
export const remarkOf = (l: Lead) => (l.activitySub && !/^(Imported|Updated by|Assigned|Added)/.test(l.activitySub) ? l.activitySub : REMARKS[[...l.id].reduce((a, c) => a + c.charCodeAt(0), 0) % REMARKS.length]);
export const platformOf = (l: Lead) => (l.campaign.includes("Instagram") ? "Instagram" : l.campaign.includes("Facebook") ? "Facebook" : "Other");

seedFollowUps(SAMPLE_LEADS);
