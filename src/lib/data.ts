/* All sample data used by the screens. Company names, people and figures are fictional. */

export type Tone = "green" | "amber" | "red" | "blue" | "violet" | "gray" | "teal" | "orange";

export interface Status {
  id: string;
  name: string;
  color: string;
  tone: Tone;
  type: "Open" | "Follow-up" | "Closed – lost" | "Closed – won";
  ask: string;
  column: boolean;
  active: boolean;
  isNew?: boolean;
}

export const STATUSES: Status[] = [
  { id: "new", name: "New", color: "#2563eb", tone: "blue", type: "Open", ask: "—", column: true, active: true },
  { id: "pending", name: "Pending", color: "#c2410c", tone: "orange", type: "Open", ask: "—", column: true, active: true },
  { id: "callback", name: "Call Back", color: "#7c3aed", tone: "violet", type: "Follow-up", ask: "Ask date & time", column: true, active: true, isNew: true },
  { id: "notconnected", name: "Not Connected", color: "#475569", tone: "gray", type: "Open", ask: "Auto retry next day", column: true, active: true },
  { id: "interested", name: "Interested", color: "#16a34a", tone: "green", type: "Follow-up", ask: "Ask budget & date", column: true, active: true },
  // real-estate pack (Setup → Call Statuses → Ready-made). A loan or education client removes these.
  { id: "sitevisit", name: "Site Visit Fixed", color: "#0d9488", tone: "teal", type: "Follow-up", ask: "Ask visit date & project", column: true, active: true },
  { id: "visitdone", name: "Site Visit Done", color: "#6d28d9", tone: "violet", type: "Follow-up", ask: "Ask feedback & next date", column: true, active: true },
  { id: "booked", name: "Booking Done", color: "#15803d", tone: "green", type: "Closed – won", ask: "Ask unit & amount", column: true, active: true },
  { id: "holding", name: "Holding", color: "#a16207", tone: "amber", type: "Follow-up", ask: "Ask hold date", column: true, active: true },
  { id: "notinterested", name: "Not Interested", color: "#b91c1c", tone: "red", type: "Closed – lost", ask: "Ask reason", column: true, active: true },
  { id: "wrong", name: "Wrong Number", color: "#9ca3af", tone: "gray", type: "Closed – lost", ask: "—", column: false, active: false },
];

export const statusById = (id: string) => STATUSES.find((s) => s.id === id) ?? STATUSES[0];
export const statusByName = (name: string) => STATUSES.find((s) => s.name === name);

export const AGENTS = [
  { name: "Priya Sharma", short: "Priya", team: "Amit V.", pending: 124, calls: 612, score: 91, talk: 48, missed: "WhatsApp no. (4)", mood: "Positive", assigned: 1240, totalCalls: 2816, converted: 96, overdue: 2, firstCall: "1m 50s", target: 92, mode: "Airtel IQ sync", device: "—", health: "100%" },
  { name: "Karan Mehta", short: "Karan", team: "Amit V.", pending: 96, calls: 548, score: 84, talk: 52, missed: "Budget (9)", mood: "Positive", assigned: 1180, totalCalls: 2544, converted: 81, overdue: 0, firstCall: "2m 40s", target: 81, mode: "Airtel IQ sync", device: "—", health: "100%" },
  { name: "Fatima Khan", short: "Fatima", team: "Amit V.", pending: 41, calls: 501, score: 80, talk: 55, missed: "Site visit offer (12)", mood: "Neutral", assigned: 990, totalCalls: 2105, converted: 66, overdue: 1, firstCall: "3m 10s", target: 66, mode: "Airtel IQ sync", device: "—", health: "100%" },
  { name: "Sneha Iyer", short: "Sneha", team: "Neha J.", pending: 88, calls: 476, score: 76, talk: 58, missed: "Budget (21)", mood: "Neutral", assigned: 1095, totalCalls: 2210, converted: 72, overdue: 5, firstCall: "4m 05s", target: 72, mode: "Mobile App + SIM", device: "Samsung A54 · v2.3", health: "98%" },
  { name: "Arjun Das", short: "Arjun", team: "Neha J.", pending: 176, calls: 402, score: 64, talk: 71, missed: "Intro, budget (38)", mood: "Mixed", assigned: 1310, totalCalls: 1980, converted: 58, overdue: 11, firstCall: "9m 30s", target: 58, mode: "Mobile App + SIM", device: "Redmi Note 12 · v2.3", health: "71%" },
  { name: "Rohit Nair", short: "Rohit", team: "Vikram S.", pending: 188, calls: 318, score: 52, talk: 77, missed: "Most steps (54)", mood: "Negative", assigned: 1020, totalCalls: 1402, converted: 31, overdue: 14, firstCall: "22m", target: 31, mode: "Mobile App + SIM", device: "Vivo Y56 · offline 2d", health: "Recorder off" },
];

export const PICK_USERS = [
  { name: "Priya Sharma", pending: 124 },
  { name: "Karan Mehta", pending: 96 },
  { name: "Fatima Khan", pending: 41 },
  { name: "Sneha Iyer", pending: 88 },
  { name: "Arjun Das", pending: 176 },
  { name: "Rohit Nair", pending: 188, leave: true },
  { name: "Tanvi Rao", pending: 30 },
  { name: "Rahul Gupta", pending: 52 },
];

export interface MetaInfo {
  campaignId: string;
  status: "Active" | "Paused" | "Completed";
  objective: "Leads" | "Awareness" | "Traffic";
  metaLeads: number;
  on: ("fb" | "ig")[];
}

export interface Campaign {
  id: string;
  name: string;
  counts: Record<string, number>;
  total: number;
  meta?: MetaInfo;
}

export const CAMPAIGNS: Campaign[] = [
  { id: "old-2025", name: "Old Leads 2025", counts: { new: 0, pending: 0, callback: 0, notconnected: 0, interested: 0, holding: 0, notinterested: 0 }, total: 0 },
  { id: "green-park", name: "Green Park – Facebook", counts: { new: 0, pending: 19, callback: 4, notconnected: 76, interested: 46, holding: 2, notinterested: 17 }, total: 164,
    meta: { campaignId: "120210448812", status: "Paused", objective: "Leads", metaLeads: 164, on: ["fb"] } },
  { id: "skyline-ig", name: "Skyline Heights – Instagram", counts: { new: 82, pending: 1477, callback: 120, notconnected: 9006, interested: 650, holding: 25, notinterested: 1975 }, total: 13335,
    meta: { campaignId: "120210559031", status: "Active", objective: "Leads", metaLeads: 13335, on: ["ig"] } },
  { id: "skyline-fb", name: "Skyline Heights – Facebook", counts: { new: 0, pending: 158, callback: 46, notconnected: 4402, interested: 7514, holding: 51, notinterested: 3809 }, total: 15980,
    meta: { campaignId: "120210559877", status: "Active", objective: "Leads", metaLeads: 15980, on: ["fb"] } },
];

/** Campaigns in the client's Meta Ads Manager that are not yet linked to a CRM campaign. */
export const META_ONLY_CAMPAIGNS: Campaign[] = [
  { id: "meta-2bhk-andheri", name: "Dec 2BHK Andheri – Lead Gen", counts: { new: 1842 }, total: 1842, meta: { campaignId: "120211002341", status: "Active", objective: "Leads", metaLeads: 1842, on: ["fb", "ig"] } },
  { id: "meta-site-visit", name: "Site Visit Booking – Retarget", counts: { new: 612 }, total: 612, meta: { campaignId: "120211002388", status: "Active", objective: "Leads", metaLeads: 612, on: ["fb"] } },
  { id: "meta-nri", name: "Skyline NRI – UAE & UK", counts: { new: 188 }, total: 188, meta: { campaignId: "120211003120", status: "Active", objective: "Leads", metaLeads: 188, on: ["fb", "ig"] } },
  { id: "meta-diwali", name: "Diwali Campaign 2026", counts: { new: 1406 }, total: 1406, meta: { campaignId: "120209871266", status: "Completed", objective: "Leads", metaLeads: 2310, on: ["fb", "ig"] } },
  { id: "meta-brand-reels", name: "Brand Awareness – Reels", counts: {}, total: 0, meta: { campaignId: "120211004410", status: "Active", objective: "Awareness", metaLeads: 0, on: ["ig"] } },
];

/** All Leads, already filtered to one campaign (and optionally one status). */
export const campaignLeadsHref = (name: string, status?: string) => `/leads?campaign=${encodeURIComponent(name)}${status ? `&status=${status}` : ""}`;
export const campaignById = (id: string) => [...CAMPAIGNS, ...META_ONLY_CAMPAIGNS].find((c) => c.id === id) ?? CAMPAIGNS[3];

export interface Lead {
  id: string;
  name: string;
  mobile: string;
  campaign: string;
  status: string; // status id
  owner: string | null;
  role: string;
  activity: string;
  activitySub: string;
  recordings: number;
}

export const ALL_LEADS: Lead[] = [
  { id: "ravi-kulkarni", name: "Ravi Kulkarni", mobile: "98xxxx4410", campaign: "Skyline Heights – Facebook", status: "interested", owner: "Priya Sharma", role: "Telecaller", activity: "Today, 04:12 pm", activitySub: "Call 3:42 by Priya", recordings: 3 },
  { id: "anita-rao", name: "Anita Rao", mobile: "97xxxx8820", campaign: "Skyline Heights – Facebook", status: "callback", owner: "Karan Mehta", role: "Telecaller", activity: "Today, 04:05 pm", activitySub: "Missed our call", recordings: 1 },
  { id: "deepak-singh", name: "Deepak Singh", mobile: "99xxxx1043", campaign: "Green Park – Facebook", status: "sitevisit", owner: "Sneha Iyer", role: "Telecaller", activity: "Today, 03:47 pm", activitySub: "Visit Sat 11 am", recordings: 2 },
  { id: "kavya-n", name: "Kavya N.", mobile: "90xxxx5532", campaign: "Skyline Heights – Instagram", status: "notconnected", owner: "Arjun Das", role: "Telecaller", activity: "Today, 03:40 pm", activitySub: "Switched off ×3", recordings: 0 },
  { id: "mohit-gupta", name: "Mohit Gupta", mobile: "88xxxx7781", campaign: "Skyline Heights – Instagram", status: "new", owner: null, role: "", activity: "Today, 10:12 am", activitySub: "Imported", recordings: 0 },
  { id: "pooja-shah", name: "Pooja Shah", mobile: "98xxxx6650", campaign: "Green Park – Facebook", status: "pending", owner: "Priya Sharma", role: "Telecaller", activity: "Yesterday, 06:20 pm", activitySub: "Updated by Priya", recordings: 2 },
  { id: "irfan-ali", name: "Irfan Ali", mobile: "70xxxx3319", campaign: "Old Leads 2025", status: "notinterested", owner: "Rohit Nair", role: "Telecaller", activity: "17 Dec, 01:10 pm", activitySub: "Budget mismatch", recordings: 1 },
  { id: "shreya-m", name: "Shreya M.", mobile: "93xxxx2208", campaign: "Skyline Heights – Instagram", status: "callback", owner: "Rohit Nair", role: "Telecaller", activity: "15 Dec, 11:00 am", activitySub: "Overdue 2 days", recordings: 4 },
  { id: "nikhil-bose", name: "Nikhil Bose", mobile: "81xxxx4012", campaign: "Skyline Heights – Facebook", status: "interested", owner: "Karan Mehta", role: "Telecaller", activity: "15 Dec, 05:30 pm", activitySub: "Loan pre-approved", recordings: 2 },
  { id: "lata-menon", name: "Lata Menon", mobile: "96xxxx7730", campaign: "Old Leads 2025", status: "pending", owner: "Arjun Das", role: "Telecaller", activity: "14 Dec, 12:02 pm", activitySub: "Updated by Arjun", recordings: 0 },
];

/** Customer email IDs (from Meta lead forms / import / added by agent). */
export const LEAD_EMAILS: Record<string, string> = {
  "ravi-kulkarni": "ravi.k@gmail.com", "anita-rao": "anita.rao@yahoo.in", "deepak-singh": "deepak.singh@outlook.com", "kavya-n": "kavya.n@gmail.com",
  "mohit-gupta": "mohitg@gmail.com", "pooja-shah": "pooja.shah@gmail.com", "irfan-ali": "irfan.ali@rediffmail.com", "shreya-m": "shreya.m@gmail.com",
  "nikhil-bose": "nikhil.bose@gmail.com", "lata-menon": "lata.menon@gmail.com",
};

/** ~230 extra sample leads (deterministic) so long tables and pagination can be tried out. */
const FIRST = ["Aarav", "Vivaan", "Aditya", "Ishaan", "Reyansh", "Ananya", "Diya", "Saanvi", "Kiara", "Myra", "Rahul", "Neha", "Rohan", "Pooja", "Vikram", "Sonal", "Amit", "Kavita", "Suresh", "Meena", "Harsh", "Tanvi", "Nitin", "Ritu"];
const LAST = ["Patil", "Shah", "Iyer", "Reddy", "Gupta", "Kulkarni", "Nair", "Joshi", "Mehta", "Desai", "Rao", "Khan", "Singh", "Das", "Menon", "Bose"];
const CAMPS = ["Skyline Heights – Facebook", "Skyline Heights – Instagram", "Green Park – Facebook", "Old Leads 2025"];
const STS = ["new", "pending", "pending", "callback", "notconnected", "notconnected", "interested", "sitevisit", "holding", "notinterested", "visitdone", "booked"];
const OWNERS = ["Priya Sharma", "Karan Mehta", "Fatima Khan", "Sneha Iyer", "Arjun Das", "Rohit Nair", null];
export const SAMPLE_LEADS: Lead[] = Array.from({ length: 230 }, (_, i) => {
  const name = `${FIRST[i % FIRST.length]} ${LAST[(Math.floor(i / FIRST.length) + i) % LAST.length]}`;
  const d = 19 - Math.floor(i / 12);
  const h = 9 + ((i * 3) % 10);
  const owner = OWNERS[(i * 11) % OWNERS.length];
  return {
    id: `s-${i + 1}`, name, mobile: `${[98, 97, 99, 90, 88, 70, 93, 81][i % 8]}xxxx${String(1000 + ((i * 7919) % 9000)).slice(-4)}`,
    campaign: CAMPS[(i * 3) % CAMPS.length], status: STS[(i * 5) % STS.length], owner, role: owner ? "Telecaller" : "",
    activity: `${Math.max(1, d)} Dec, ${String(h > 12 ? h - 12 : h).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`,
    activitySub: owner ? `Updated by ${owner.split(" ")[0]}` : "Imported", recordings: (i * 3) % 4,
  };
});

export const ALL_LEAD_COUNTS: Record<string, number> = { all: 48210, new: 312, pending: 1635, callback: 412, notconnected: 13408, interested: 7144, sitevisit: 1240, visitdone: 610, booked: 186, holding: 178, notinterested: 7980 };

export const CAMPAIGN_LEADS: Lead[] = [
  { id: "c1", name: "Ramesh Kumar", mobile: "96677xxx22", campaign: "", status: "pending", owner: "Priya", role: "Telecaller", activity: "18 Dec, 07:56 pm", activitySub: "", recordings: 2 },
  { id: "c2", name: "Sunita Devi", mobile: "97710xxx20", campaign: "", status: "pending", owner: "Priya", role: "Telecaller", activity: "18 Dec, 07:56 pm", activitySub: "", recordings: 0 },
  { id: "c3", name: "Anil Verma", mobile: "97031xxx94", campaign: "", status: "callback", owner: "Priya", role: "Telecaller", activity: "18 Dec, 07:56 pm", activitySub: "Call at 6 pm", recordings: 1 },
  { id: "c4", name: "Meena Sharma", mobile: "94592xxx62", campaign: "", status: "pending", owner: "Priya", role: "Telecaller", activity: "18 Dec, 07:56 pm", activitySub: "", recordings: 0 },
  { id: "c5", name: "Rajesh Sharma", mobile: "99489xxx06", campaign: "", status: "pending", owner: "Karan", role: "Telecaller", activity: "18 Dec, 07:29 pm", activitySub: "Updated by Sneha", recordings: 3 },
  { id: "c6", name: "Pooja Hivale", mobile: "95617xxx50", campaign: "", status: "holding", owner: "Karan", role: "Telecaller", activity: "18 Dec, 07:29 pm", activitySub: "Updated by Sneha", recordings: 2 },
  { id: "c7", name: "Kamla Bai", mobile: "99498xxx81", campaign: "", status: "pending", owner: "Karan", role: "Telecaller", activity: "18 Dec, 07:29 pm", activitySub: "Updated by Sneha", recordings: 1 },
  { id: "c8", name: "Santosh Kumar", mobile: "91829xxx87", campaign: "", status: "notconnected", owner: "Fatima", role: "Telecaller", activity: "18 Dec, 07:27 pm", activitySub: "Updated by Sneha", recordings: 0 },
  { id: "c9", name: "Geeta Rani", mobile: "70115xxx81", campaign: "", status: "pending", owner: "Fatima", role: "Telecaller", activity: "18 Dec, 07:27 pm", activitySub: "Updated by Sneha", recordings: 4 },
  { id: "c10", name: "Mohan Lal", mobile: "99541xxx95", campaign: "", status: "pending", owner: "Fatima", role: "Telecaller", activity: "18 Dec, 07:27 pm", activitySub: "Updated by Sneha", recordings: 1 },
];

export interface TLine {
  who: "agent" | "customer";
  name: string;
  t: string;
  text: string;
}

export const RAVI_TRANSCRIPT: TLine[] = [
  { who: "agent", name: "Priya", t: "0:00", text: "Namaste, main Priya bol rahi hoon Acme Realty se. Aapne Facebook par 2BHK ke liye enquiry ki thi?" },
  { who: "customer", name: "Ravi", t: "0:07", text: "Haan ji, Andheri East mein dekh raha hoon." },
  { who: "agent", name: "Priya", t: "0:12", text: "Bilkul. Aapka [[budget]] roughly kitna hai?" },
  { who: "customer", name: "Ravi", t: "0:16", text: "Ek se {{sava crore tak}}." },
  { who: "agent", name: "Priya", t: "0:21", text: "Hamare project mein 2BHK 1.08 Cr se shuru hai, east facing bhi available hai." },
  { who: "customer", name: "Ravi", t: "0:30", text: "Accha. ((Parking ka kya hai?)) Brochure WhatsApp kar dijiye." },
  { who: "agent", name: "Priya", t: "0:36", text: "Zaroor. Kal shaam 4:30 baje call karun? [[Site visit]] bhi plan kar lenge." },
  { who: "customer", name: "Ravi", t: "0:42", text: "Haan, <<kal chalega>>." },
];

export const RAVI_TRANSCRIPT_EN: TLine[] = [
  { who: "agent", name: "Priya", t: "0:00", text: "Hello, this is Priya from Acme Realty. You enquired about a 2BHK on Facebook?" },
  { who: "customer", name: "Ravi", t: "0:07", text: "Yes, I'm looking in Andheri East." },
  { who: "agent", name: "Priya", t: "0:12", text: "Sure. Roughly what is your [[budget]]?" },
  { who: "customer", name: "Ravi", t: "0:16", text: "Between one and {{one and a quarter crore}}." },
  { who: "agent", name: "Priya", t: "0:21", text: "In our project 2BHK starts at 1.08 Cr, east facing is also available." },
  { who: "customer", name: "Ravi", t: "0:30", text: "Okay. ((What about parking?)) Please WhatsApp the brochure." },
  { who: "agent", name: "Priya", t: "0:36", text: "Sure. Shall I call tomorrow at 4:30 pm? We can plan a [[site visit]] too." },
  { who: "customer", name: "Ravi", t: "0:42", text: "Yes, <<tomorrow works>>." },
];

export const GEETA_CALLS = [
  { when: "18 Dec, 07:27 pm", len: "2:48", by: "Fatima", status: "pending" },
  { when: "16 Dec, 11:05 am", len: "1:12", by: "Fatima", status: "callback" },
  { when: "14 Dec, 04:40 pm", len: "0:35", by: "Sneha", status: "notconnected" },
  { when: "12 Dec, 10:18 am", len: "3:55", by: "Sneha", status: "holding" },
];

export const GEETA_TRANSCRIPT: TLine[] = [
  { who: "agent", name: "Fatima (Agent)", t: "0:00", text: "Namaste ji, Acme Realty se Fatima bol rahi hoon. Aapne Skyline Heights ke liye enquiry ki thi?" },
  { who: "customer", name: "Customer", t: "0:08", text: "Haan, Andheri mein 2BHK dekh raha hoon." },
  { who: "agent", name: "Fatima (Agent)", t: "0:15", text: "2BHK 1.08 Cr se shuru hai, Saturday ko free site visit bhi hai." },
  { who: "customer", name: "Customer", t: "0:27", text: "Loan approval baaki hai, ((agle hafte call karna))." },
  { who: "agent", name: "Fatima (Agent)", t: "0:35", text: "Theek hai, main 24 tareekh ko call karti hoon." },
];

export const CALL_LOGS = [
  { id: "c1", time: "4:12 PM", agent: "Priya Sharma", lead: "Ravi Kulkarni", result: "Connected", dur: "3:42", via: "Airtel IQ", status: "Interested", rec: "play", tr: "Ready" },
  { id: "c2", time: "4:09 PM", agent: "Sneha Iyer", lead: "Deepak Singh", result: "Connected", dur: "5:10", via: "Mobile App", status: "Site Visit Fixed", rec: "play", tr: "Ready" },
  { id: "c3", time: "4:05 PM", agent: "Karan Mehta", lead: "Anita Rao", result: "No answer", dur: "0:00", via: "Airtel IQ", status: "Ringing", rec: "none", tr: "" },
  { id: "c4", time: "4:02 PM", agent: "Front Desk", lead: "Kavya N.", result: "Connected", dur: "2:10", via: "Desk Recorder", status: "Call Back", rec: "play", tr: "Ready" },
  { id: "c5", time: "3:58 PM", agent: "Tanvi Rao", lead: "Nikhil Bose", result: "Connected", dur: "1:55", via: "Call Log", status: "Interested", rec: "noaudio", tr: "" },
  { id: "c6", time: "3:51 PM", agent: "Rohit Nair", lead: "Shreya M.", result: "No call found", dur: "—", via: "—", status: "Not Reachable", rec: "flagged", tr: "" },
  { id: "c7", time: "3:47 PM", agent: "Fatima Khan", lead: "Vivek Arora", result: "Connected", dur: "4:21", via: "Tata Smartflo", status: "Site Visit Fixed", rec: "play", tr: "Ready" },
  { id: "c8", time: "3:40 PM", agent: "Arjun Das", lead: "Lata Menon", result: "Connected", dur: "0:48", via: "Mobile App", status: "Call Back", rec: "missing", tr: "" },
  { id: "c9", time: "3:31 PM", agent: "Gaurav (Field)", lead: "Gaurav Jain", result: "Connected", dur: "6:48", via: "Mobile App", status: "Visit Done", rec: "play", tr: "Transcribing" },
];

export const BRANCHES = [
  { name: "Mumbai – Andheri", code: "MUM-AND · West region", head: "Rahul Kapoor", team: "2 · 4 · 24", open: "18,420", calls: 512, conv: "4.6%", overdue: 14, key: "Own key" },
  { name: "Thane", code: "THN · West region", head: "Sunita Rao", team: "1 · 3 · 16", open: "11,206", calls: 318, conv: "4.1%", overdue: 9, key: "Company key" },
  { name: "Pune – Baner", code: "PUN-BAN · West region", head: "Manoj Pillai", team: "1 · 2 · 12", open: "9,860", calls: 254, conv: "3.7%", overdue: 11, key: "Company key" },
  { name: "Bengaluru – Whitefield", code: "BLR-WHF · South region", head: "Kavitha R.", team: "1 · 2 · 10", open: "6,140", calls: 201, conv: "3.9%", overdue: 3, key: "Own key" },
  { name: "Hyderabad", code: "HYD · South region", head: "Imran S.", team: "1 · 1 · 6", open: "2,584", calls: 96, conv: "2.8%", overdue: 1, key: "Company key" },
];

export const CLIENTS = [
  { name: "Acme Realty Pvt Ltd", plan: "Growth", users: "42 / 50", leads: "48,210", calls: "48,120", health: 92, active: "2 min ago", status: "Active" },
  { name: "BrightPath Education", plan: "Enterprise", users: "186 / 250", leads: "3,12,400", calls: "1,10,230", health: 88, active: "Just now", status: "Active" },
  { name: "Nova Insurance", plan: "Growth", users: "38 / 50", leads: "61,880", calls: "39,880", health: 71, active: "1 hr ago", status: "Active" },
  { name: "UrbanNest Interiors", plan: "Starter", users: "9 / 10", leads: "4,120", calls: "—", health: 46, active: "3 hr ago", status: "Trial · 4d" },
  { name: "FinEdge Loans", plan: "Enterprise", users: "221 / 300", leads: "4,05,770", calls: "1,92,400", health: 90, active: "5 min ago", status: "Active" },
  { name: "Skyline Motors", plan: "Growth", users: "27 / 50", leads: "22,460", calls: "3,120", health: 38, active: "2 days ago", status: "Inactive" },
  { name: "MediCare Clinics", plan: "Starter", users: "6 / 10", leads: "2,980", calls: "—", health: 29, active: "9 days ago", status: "Suspended" },
  { name: "GreenLeaf Solar", plan: "Growth", users: "44 / 50", leads: "37,105", calls: "21,400", health: 84, active: "20 min ago", status: "Active" },
];

export const SARVAM_LANGUAGES = ["Hindi", "English (Indian)", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Odia", "Assamese", "Urdu", "Konkani", "Maithili", "Nepali", "Sanskrit", "Sindhi", "Kashmiri", "Dogri", "Manipuri", "Bodo", "Santali"];

export function healthTone(n: number): Tone {
  return n >= 80 ? "green" : n >= 60 ? "amber" : "red";
}

export function initials(name: string): string {
  return name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export const fmt = (n: number) => n.toLocaleString("en-IN");
