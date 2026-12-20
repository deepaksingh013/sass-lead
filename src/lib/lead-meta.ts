import type { Lead } from "./data";

/* Lead helpers shared by All Leads, the lead view drawer and search. Demo values stand in for real lead fields. */

/** Demo next follow-up per lead (the real app reads this from the lead's follow-up). */
export const NEXT: Record<string, { when: string; today?: boolean; overdue?: boolean }> = {
  "ravi-kulkarni": { when: "Today, 4:30 PM", today: true },
  "anita-rao": { when: "Today, 6:00 PM", today: true },
  "deepak-singh": { when: "Sat, 11:00 AM" },
  "pooja-shah": { when: "Yesterday, 6:00 PM", overdue: true },
  "shreya-m": { when: "15 Dec, 11:00 AM", overdue: true },
  "nikhil-bose": { when: "Tomorrow, 11:00 AM" },
  "lata-menon": { when: "Today, 7:30 PM", today: true },
};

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
