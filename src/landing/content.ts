/**
 * All landing-page copy in one place.
 * Every feature listed here exists in the LeadPilot CRM panel (see src/app/(panel)).
 * Screenshots in /public/landing are real captures of that panel with demo data.
 */

export const BRAND = { name: "LeadPilot", tagline: "The CRM for Indian telecalling & sales teams" };

export type Shot = { src: string; alt: string };
export const shot = (name: string, alt: string): Shot => ({ src: `/landing/${name}.webp`, alt });

/** dots drawn on a screenshot: x/y in % of the image */
export type Hotspot = { x: number; y: number; title: string; text: string };

/** every page of the marketing site */
export const R = {
  home: "/landing",
  features: "/landing/features",
  how: "/landing/how-it-works",
  pricing: "/landing/pricing",
  faq: "/landing/faq",
  contact: "/landing/contact",
  demo: "/login",
} as const;

export const NAV_LINKS = [
  { href: R.features, label: "Features" },
  { href: R.how, label: "How it works" },
  { href: R.pricing, label: "Pricing" },
  { href: R.faq, label: "FAQ" },
  { href: R.contact, label: "Contact" },
];

export const PROOF = [
  "Facebook & Instagram Lead Ads",
  "Call transcripts in 23 Indian languages",
  "Hinglish handled in the same call",
  "Excel & CSV import",
  "WhatsApp inbox",
  "Your own call statuses",
  "Branches & regions",
  "Role-based access",
  "Duplicate detection",
  "Scheduled report exports",
];

export const PILLARS = [
  {
    k: "01",
    title: "Capture every lead the moment it arrives",
    text: "Leads from your Facebook and Instagram instant forms land in the CRM on their own and are given to the right person by your rules. Old data comes in from Excel in four simple steps.",
    points: ["Meta Lead Ads sync", "Auto-assign rules", "Excel / CSV import with column matching"],
  },
  {
    k: "02",
    title: "Never let a follow-up slip again",
    text: "Every callback becomes a follow-up with a date and time. Your team sees what is overdue, what is due today and what comes next — and managers see who is falling behind.",
    points: ["Overdue & today buckets", "One-click reschedule", "Bulk re-assign"],
  },
  {
    k: "03",
    title: "Know what was said on every call",
    text: "Call recordings are matched to the lead and turned into transcripts in Indian languages — even Hinglish. AI suggests the call status and next step, and the agent just confirms.",
    points: ["Recording on every lead", "Transcripts in 23 languages", "AI-suggested status"],
  },
];

export const STATS = [
  { n: 23, suffix: "", label: "Indian languages auto-detected in call transcripts" },
  { n: 4, suffix: " steps", label: "to import a whole Excel sheet, with duplicates caught" },
  { n: 1, suffix: " screen", label: "for a lead's calls, notes, WhatsApp, email and follow-ups" },
  { n: 0, suffix: " lost", label: "calls or notes when duplicate leads are merged" },
];

export type FeatureCard = { id: string; icon: string; title: string; text: string; size?: "lg" | "md" };
export const FEATURES: FeatureCard[] = [
  { id: "capture", icon: "Megaphone", title: "Meta Lead Ads & campaigns", text: "Facebook and Instagram form leads arrive by themselves, grouped by campaign.", size: "lg" },
  { id: "leads", icon: "Users", title: "All Leads", text: "Status tabs, inline filters, your own columns and a lead drawer that opens in place.", size: "lg" },
  { id: "pipeline", icon: "Tags", title: "Your own call statuses", text: "Name, colour and fields per status — your pipeline, your words." },
  { id: "followups", icon: "CalendarClock", title: "Follow-ups & overdue", text: "Today, tomorrow, this week — and what was missed." },
  { id: "calls", icon: "AudioLines", title: "Recordings & AI transcripts", text: "Hindi, English, Hinglish and 20 more languages." },
  { id: "whatsapp", icon: "MessageCircle", title: "WhatsApp & email", text: "Chats and mails sit on the lead, with quick templates." },
  { id: "import", icon: "Upload", title: "Import & clean data", text: "Excel/CSV wizard, custom fields, duplicate merge with undo." },
  { id: "team", icon: "Network", title: "Team, branches & hand-offs", text: "Re-assign, transfer, team hierarchy and branches." },
  { id: "dashboard", icon: "LayoutDashboard", title: "Live dashboard", text: "Completion rate, funnel and best time to call, with filters.", size: "md" },
  { id: "reports", icon: "FileBarChart", title: "Reports & exports", text: "Excel, CSV or PDF — or emailed every Monday.", size: "md" },
  { id: "roles", icon: "ShieldCheck", title: "Roles & permissions", text: "Agents see their leads. Leaders see their team. Admins see all.", size: "md" },
];

export type TourStep = { id: string; label: string; title: string; text: string; shot: Shot };
export const TOUR: TourStep[] = [
  { id: "t1", label: "Dashboard", title: "Start the day knowing exactly what matters", text: "Totals, completion rate, follow-ups and best time to call — filtered by branch, team, agent, campaign or status.", shot: shot("dashboard", "LeadPilot dashboard with KPIs and charts") },
  { id: "t2", label: "All Leads", title: "Every lead, one clean table", text: "Status tabs your admin can reorder, a filter for every field, follow-ups set right from the row and custom fields — compact enough for a 14-inch laptop.", shot: shot("leads", "All Leads table with status tabs") },
  { id: "t3", label: "Update a call", title: "Update a call in two clicks", text: "Pick what happened, fill only the fields that status needs, and the follow-up is set. Customer details live in their own tab.", shot: shot("update", "Update lead popup with call statuses") },
  { id: "t4", label: "Follow-ups", title: "Follow-ups sorted for you", text: "Overdue, today, tomorrow, this week and later. Move a follow-up or update the lead without leaving the list.", shot: shot("follow-ups", "Follow-ups page with buckets") },
  { id: "t5", label: "Call transcript", title: "Read the call instead of replaying it", text: "Recording, Hinglish transcript, English translation, AI call notes and next steps you can apply in one click.", shot: shot("call", "Call recording with transcript and AI notes") },
  { id: "t6", label: "Reports", title: "Export exactly what you need", text: "Choose the report, statuses, filters and columns. Download now or have it emailed every Monday.", shot: shot("reports", "Report export builder") },
];

export type Showcase = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  bullets: { t: string; d: string }[];
  shots: Shot[];
  hotspots?: Hotspot[];
  dark?: boolean;
};

export const SHOWCASES: Showcase[] = [
  {
    id: "capture",
    eyebrow: "Lead capture",
    title: "Leads from your ads, in the CRM in seconds",
    text: "Connect your Meta business account once. Every instant form on Facebook and Instagram syncs on its own, and each lead is assigned by your rules. Turn any form off with a switch.",
    bullets: [
      { t: "Speed-to-lead, live", d: "See when each lead came in, when it was assigned and when it got its first call." },
      { t: "Team leaders are alerted", d: "If a lead is not called within 30 minutes, the team leader is told and it can move to the next free agent." },
      { t: "Campaigns, your way", d: "Fetch campaigns from Ads Manager, or make your own for walk-ins, events and old data — and link them to Meta later." },
    ],
    shots: [shot("meta", "Meta Lead Ads sync screen"), shot("campaigns", "Campaigns with lead status bars")],
    hotspots: [
      { x: 20, y: 26, title: "Today at a glance", text: "Leads today, time to assign, time to first call." },
      { x: 40, y: 51, title: "Your fields, mapped", text: "Choose where each answer of the form is saved." },
      { x: 53, y: 62, title: "On / off", text: "Stop pulling leads from a form with one switch." },
      { x: 78, y: 43, title: "Speed-to-lead live", text: "Received → assigned → first call, for every lead." },
      { x: 95, y: 64, title: "Not called in 30 min", text: "Team leader notified, lead can move to the next agent." },
    ],
  },
  {
    id: "leads",
    eyebrow: "Lead management",
    title: "One table your whole team understands",
    text: "All Leads is built for people who work leads all day: tabs for your statuses, filters always in sight, the columns you choose, and a drawer that opens a lead without losing your place.",
    bullets: [
      { t: "Tabs from your statuses", d: "Admins choose and order the tabs; All and New stay fixed." },
      { t: "A filter for every field", d: "Campaign, assigned, added and follow-up on top; all others, your own fields included, in one popup with counts." },
      { t: "Your own columns", d: "Show, hide or reorder columns, and set the next follow-up straight from the row." },
    ],
    shots: [shot("leads", "All Leads table"), shot("filters", "All filters in one popup"), shot("lead-drawer", "Lead details drawer")],
    hotspots: [
      { x: 46, y: 15.5, title: "Filters on top", text: "Search, campaign, assigned, added, follow-up — all inline." },
      { x: 82, y: 15.5, title: "More filters", text: "Every filter in one popup, your own fields included." },
      { x: 27, y: 20.5, title: "Status tabs", text: "Counts per status, in the order your admin set." },
      { x: 78, y: 28, title: "Next follow-up", text: "See it, set it or change it from the row." },
      { x: 92, y: 37, title: "Update & more", text: "Update the call, or open more actions, right from the row." },
    ],
  },
  {
    id: "customers",
    eyebrow: "Customer details",
    title: "Customer details that fill themselves in, call by call",
    text: "The update popup has two tabs: what happened on the call, and the customer's details. Missing details are flagged so agents ask for them on the next call.",
    bullets: [
      { t: "Custom fields", d: "Make your own fields in 19 types — text, dropdown, amount in ₹, date, file and more — in your own sections, with a live preview." },
      { t: "Pincode fills the state", d: "Type a pincode and the state is filled for you." },
      { t: "Nothing goes missing", d: "Missing details are marked on the lead, so the agent asks on the next call." },
    ],
    shots: [shot("fields", "Customer fields setup"), shot("update-details", "Customer details tab"), shot("update", "Call update tab")],
    hotspots: [
      { x: 46, y: 32, title: "19 field types", text: "From short text to amount in ₹, date and file." },
      { x: 26, y: 73, title: "Your own choices", text: "Add the options of a dropdown right here." },
      { x: 64, y: 32, title: "Required or hidden", text: "Decide what must be filled and what is shown." },
      { x: 95, y: 25.5, title: "Live preview", text: "Exactly what the telecaller sees." },
    ],
  },
  {
    id: "pipeline",
    eyebrow: "Sales pipeline",
    title: "Your pipeline, in your own words",
    text: "Every business talks about leads differently. In LeadPilot you define the call statuses — name, colour, icon — and exactly what an agent must fill for each one. Dashboards, tabs and reports follow them automatically.",
    bullets: [
      { t: "Fields per status", d: "Call Back asks for a time. Interested asks for a follow-up. Site Visit Fixed asks for the visit date and project." },
      { t: "Open, follow-up, won, lost", d: "Each status belongs to a stage, so every chart groups it correctly." },
      { t: "Quick notes", d: "One-tap notes per status so agents type less." },
    ],
    shots: [shot("statuses", "Call statuses setup")],
    hotspots: [
      { x: 17, y: 35, title: "Your statuses", text: "Drag to reorder. New is fixed so every lead has a start." },
      { x: 41, y: 35, title: "Colour & icon", text: "The same colour shows on tabs, charts and pills." },
      { x: 50, y: 45, title: "What the telecaller fills", text: "Date & time, choice, yes/no, text or number — required or optional." },
      { x: 88, y: 16, title: "Live preview", text: "See exactly what your telecaller will see." },
    ],
  },
  {
    id: "followups",
    eyebrow: "Tasks & follow-ups",
    title: "Follow-ups that nobody forgets",
    text: "Every callback and interested lead gets a date. LeadPilot sorts them into overdue, today, tomorrow, this week and later — and the overdue page shows who is late and by how much.",
    bullets: [
      { t: "Move in one click", d: "Reschedule to later today, tomorrow or next week without opening the lead." },
      { t: "Overdue, filtered", d: "By person, status, campaign and how late — with the people who have the most overdue." },
      { t: "Fix it in bulk", d: "Re-assign overdue leads to one person, push them to tomorrow or send a reminder." },
    ],
    shots: [shot("follow-ups", "Follow-ups buckets"), shot("overdue", "Overdue follow-ups")],
    hotspots: [
      { x: 41, y: 17, title: "Buckets", text: "Overdue, today, tomorrow, this week, later." },
      { x: 91, y: 34, title: "Move", text: "Reschedule a follow-up straight from the list." },
      { x: 96, y: 39, title: "Update", text: "Log the call and set the next follow-up." },
    ],
  },
  {
    id: "calls",
    eyebrow: "Calls, recordings & AI",
    title: "Every call recorded, transcribed and summarised",
    text: "Calls from your calling provider or the mobile app are matched to the lead automatically. Recordings can also be uploaded — the phone number in the file name finds the lead. Then speech AI writes the transcript in the language spoken.",
    bullets: [
      { t: "23 Indian languages", d: "Auto-detected per call, with mixed speech like Hinglish handled in the same call." },
      { t: "AI notes & next steps", d: "Need, location, objections, and a suggested status and follow-up the agent can apply." },
      { t: "Your own Sarvam key", d: "Transcripts run on your own Sarvam account, and Sarvam bills you directly." },
    ],
    shots: [shot("call", "Call transcript"), shot("uploads", "Upload recordings")],
    hotspots: [
      { x: 28, y: 22, title: "Recording player", text: "Speed control and skip silence." },
      { x: 20.5, y: 37, title: "Hinglish transcript", text: "Original, English, or side by side." },
      { x: 81, y: 17, title: "Share a clip", text: "Send just the 30 seconds that matter." },
      { x: 82, y: 35, title: "Call notes", text: "Need, location and objections, highlighted." },
      { x: 95, y: 57, title: "Next steps", text: "Apply the suggested status and follow-up in one click." },
    ],
    dark: true,
  },
  {
    id: "whatsapp",
    eyebrow: "WhatsApp & email",
    title: "Conversations stay with the lead",
    text: "Reply to WhatsApp chats with quick templates and update the lead from the same screen. Send emails from your company domain, with each agent's mails kept on the lead.",
    bullets: [
      { t: "WhatsApp inbox", d: "Chats, templates and lead updates side by side, on your own WhatsApp Business number." },
      { t: "Company email", d: "Sent from your domain; agents can connect their own Gmail or Outlook." },
      { t: "One history", d: "Calls, chats, mails and notes in one timeline." },
    ],
    shots: [shot("whatsapp", "WhatsApp inbox"), shot("email", "Email screen")],
  },
  {
    id: "import",
    eyebrow: "Import & data quality",
    title: "Bring your old data in — clean",
    text: "Upload an Excel or CSV file and LeadPilot matches the columns for you. It checks every row before anything is saved: ready, already in the CRM, repeated in the file, or wrong number.",
    bullets: [
      { t: "Smart column matching", d: "\u201cMobile No\u201d, \u201cPhone\u201d or \u201cWhatsApp\u201d all map to Mobile. Unknown columns can become new fields." },
      { t: "You decide on duplicates", d: "Skip, update the existing lead, or add anyway. Undo the whole import later." },
      { t: "Duplicate leads, fixed", d: "See numbers saved twice, given to two agents or called twice — and merge without losing calls or notes." },
    ],
    shots: [shot("import", "Import column matching"), shot("duplicates", "Duplicate leads")],
    hotspots: [
      { x: 38, y: 21.5, title: "Four steps", text: "Upload, match columns, check leads, finish." },
      { x: 76, y: 38, title: "Auto-matched", text: "Columns are matched for you — change any of them." },
      { x: 86, y: 57.5, title: "Saved with every lead", text: "Your fields, and a button to make a new one." },
    ],
  },
  {
    id: "team",
    eyebrow: "Team collaboration",
    title: "Hand leads over without losing a thing",
    text: "People go on leave, teams change, agents leave. Re-assign a selection of leads in bulk, or open one person's leads and transfer them, with a history of every change.",
    bullets: [
      { t: "Re-assign", d: "Filter by status, owner, campaign or last worked; give them to one person or the unassigned pool." },
      { t: "Lead transfer", d: "One table shows each person's total, pending, follow-up, completed, rejected and overdue leads." },
      { t: "Hierarchy & branches", d: "See who reports to whom, and run several branches and regions in one account." },
    ],
    shots: [shot("transfer", "Lead transfer"), shot("reassign", "Re-assign leads"), shot("hierarchy", "Team hierarchy"), shot("branches", "Branches")],
  },
  {
    id: "dashboard",
    eyebrow: "Dashboard & analytics",
    title: "A dashboard that follows your business",
    text: "Your statuses and your fields drive every number. Filter by period, branch, team, agent, campaign, status, platform, source, state and more — then save the view as your default.",
    bullets: [
      { t: "Charts that explain themselves", d: "Completion rate, leads over time, platforms, status share, funnel, campaigns, best time to call, agents." },
      { t: "Click a number, see the leads", d: "Due today, overdue, unassigned and won, each compared with last month." },
      { t: "Everyone gets their own", d: "Agents see their own numbers; managers see their team or the whole company." },
    ],
    shots: [shot("dashboard", "Admin dashboard"), shot("agent-dashboard", "Agent dashboard")],
    hotspots: [
      { x: 63.5, y: 15.5, title: "More filters", text: "Narrow the whole dashboard, by your own fields too." },
      { x: 26, y: 25, title: "KPIs vs last month", text: "Up or down, at a glance." },
      { x: 27, y: 45, title: "Completion rate", text: "How much of the planned work is done." },
      { x: 56, y: 94, title: "Best time to call", text: "When your customers actually pick up." },
    ],
  },
  {
    id: "reports",
    eyebrow: "Reports & insights",
    title: "Reports anyone can build",
    text: "Pick leads, calls, follow-ups or agent performance. Choose statuses, filters and exactly the columns you want — including your own fields. Download, email, or schedule it every Monday.",
    bullets: [
      { t: "Excel, CSV or PDF", d: "With a live count of rows before you export." },
      { t: "Scheduled", d: "Have the report emailed every Monday." },
      { t: "Quick exports", d: "This month's leads, interested leads, overdue follow-ups, calls or agent performance in one click." },
    ],
    shots: [shot("reports", "Report export builder")],
    hotspots: [
      { x: 27, y: 22, title: "Quick export", text: "Ready-made reports in one click." },
      { x: 25, y: 35.5, title: "What to export", text: "Leads, calls & recordings, follow-ups or agent performance." },
      { x: 90.5, y: 51, title: "Format", text: "Excel, CSV or PDF." },
      { x: 90.5, y: 63, title: "Every Monday", text: "Schedule it once, get it every week." },
    ],
  },
  {
    id: "roles",
    eyebrow: "Roles & permissions",
    title: "The right screen for every person",
    text: "Build your own roles from top to bottom — the order is who reports to whom. Telecallers only see their own leads, team leaders see their team, admins manage settings, branches and users.",
    bullets: [
      { t: "Agent", d: "Dashboard, own leads, follow-ups, overdue, WhatsApp, email and recordings." },
      { t: "Team leader", d: "Their team's leads, re-assign, transfer and reports — no company settings." },
      { t: "Admin", d: "Everything: statuses, Meta, users, branches, roles and integrations." },
    ],
    shots: [shot("roles", "Roles & hierarchy"), shot("users", "Users")],
  },
];

export const AUTOPILOT = [
  { icon: "Zap", title: "Meta leads captured", text: "Instant-form leads arrive and are assigned by your rules — no downloads." },
  { icon: "BellRing", title: "Late leads escalated", text: "Not called in 30 minutes? The team leader is told and the lead can move on." },
  { icon: "Sparkles", title: "AI suggests the status", text: "After a call, AI proposes the status; the agent confirms with one click." },
  { icon: "CopyCheck", title: "Duplicates caught", text: "Repeated numbers from Meta and imports are spotted and can be merged." },
  { icon: "CalendarCheck", title: "Follow-ups sorted", text: "Overdue, today, tomorrow and later — sorted for each person automatically." },
  { icon: "Mail", title: "Reports delivered", text: "Exports emailed every Monday to whoever needs them." },
  { icon: "UserMinus", title: "Leave handled", text: "Agents on leave are skipped; leads of deactivated users are transferred." },
  { icon: "MapPin", title: "State from pincode", text: "Enter a pincode and the state fills in by itself." },
];

export const INTEGRATIONS = [
  { name: "Facebook Lead Ads", group: "Lead sources", icon: "Megaphone" },
  { name: "Instagram Lead Ads", group: "Lead sources", icon: "Camera" },
  { name: "Excel & CSV", group: "Lead sources", icon: "FileSpreadsheet" },
  { name: "WhatsApp", group: "Conversations", icon: "MessageCircle" },
  { name: "Company email (SMTP)", group: "Conversations", icon: "AtSign" },
  { name: "Gmail & Outlook", group: "Conversations", icon: "Mail" },
  { name: "Cloud calling providers", group: "Calls", icon: "PhoneCall" },
  { name: "Android app + SIM", group: "Calls", icon: "Smartphone" },
  { name: "Sarvam speech AI", group: "AI", icon: "AudioLines" },
];

export const HOW = [
  { n: "1", title: "Connect your lead sources", text: "Link Meta Lead Ads, or import your Excel sheet. Campaigns are created for you.", icon: "Plug" },
  { n: "2", title: "Shape it to your business", text: "Set your call statuses, the fields each one needs, your custom fields and roles.", icon: "SlidersHorizontal" },
  { n: "3", title: "Your team works the leads", text: "Agents follow the queue, update calls in two clicks and never miss a follow-up.", icon: "Headset" },
  { n: "4", title: "See everything, improve", text: "Dashboards, transcripts and reports show what's working and who needs help.", icon: "TrendingUp" },
];

export const JOURNEY = [
  { time: "10:02 AM", title: "Riya fills an Instagram form", text: "Interested in a 2 BHK — the lead lands in the \u201cSkyline Heights – Instagram\u201d campaign.", tone: "#e1306c" },
  { time: "10:02 AM", title: "Assigned to Priya", text: "Your assignment rules give the lead to Priya. It shows in her New tab.", tone: "#4f46e5" },
  { time: "10:05 AM", title: "Priya calls", text: "The call is logged and the recording is attached to Riya's lead automatically.", tone: "#2563eb" },
  { time: "10:06 AM", title: "Transcript & AI notes", text: "Hinglish transcript ready. AI notes: budget 1.2 Cr, wants east-facing, suggests \u201cCall Back\u201d.", tone: "#7c3aed" },
  { time: "10:07 AM", title: "One-click update", text: "Priya confirms Call Back for tomorrow 4:30 PM and fills the pincode — state fills itself.", tone: "#0d9488" },
  { time: "Next day", title: "Follow-up due", text: "Riya appears in Today's follow-ups. If Priya is late, it shows in Overdue for her team leader.", tone: "#d97706" },
  { time: "Day 3", title: "Interested → site visit", text: "Status moves to Site Visit Fixed, with the visit date. The dashboard funnel and campaign numbers update for the manager.", tone: "#16a34a" },
];

export const ROLE_VIEWS = [
  {
    id: "agent",
    label: "Telecaller",
    title: "A clear list of who to call next",
    points: ["Their own dashboard: due today, overdue, calls and won", "Today's follow-ups and overdue, sorted", "Two-click call updates with only the fields that matter", "WhatsApp, email and recordings on the lead"],
    shot: shot("agent-dashboard", "Telecaller dashboard"),
  },
  {
    id: "tl",
    label: "Team leader",
    title: "See the team, fix problems fast",
    points: ["Team performance: calls and won leads for each person", "Overdue by person, re-assign in bulk", "Alerts when new leads wait more than 30 minutes", "Read transcripts to coach on real calls"],
    shot: shot("overdue", "Overdue follow-ups for a team leader"),
  },
  {
    id: "owner",
    label: "Owner / admin",
    title: "Run the whole operation from one place",
    points: ["Dashboards by branch, team, campaign and source", "Campaign results: which ads bring interested leads", "Statuses, fields, roles and branches set your way", "Scheduled exports for accounts and management"],
    shot: shot("branches", "Branches overview"),
  },
];

export const INDUSTRIES = [
  { icon: "Building2", title: "Real estate", text: "Project-wise campaigns, site-visit follow-ups, budget and BHK fields." },
  { icon: "GraduationCap", title: "Education & coaching", text: "Course enquiries, counsellor queues, admission follow-ups." },
  { icon: "ShieldCheck", title: "Insurance & loans", text: "Document follow-ups, callback times, branch-wise teams." },
  { icon: "Sun", title: "Solar & home services", text: "Site survey scheduling, pincode-wise leads, field + office teams." },
  { icon: "Stethoscope", title: "Clinics & healthcare", text: "Appointment callbacks, treatment interest, reminders." },
  { icon: "Car", title: "Auto dealers", text: "Test-drive follow-ups, model interest, showroom branches." },
];

export const COMPARE = {
  cols: ["Spreadsheets + WhatsApp", "Generic CRM", "LeadPilot"],
  rows: [
    ["Meta Lead Ads arrive on their own", "no", "partial", "yes"],
    ["Statuses & fields in your words", "partial", "partial", "yes"],
    ["Follow-ups sorted by overdue / today", "no", "yes", "yes"],
    ["Call recordings on the lead", "no", "partial", "yes"],
    ["Transcripts in Indian languages & Hinglish", "no", "no", "yes"],
    ["Built for telecalling teams on laptops", "no", "no", "yes"],
    ["Duplicate merge without losing calls", "no", "partial", "yes"],
  ] as [string, string, string, string][],
};

export type Plan = {
  id: string; name: string; who: string; monthly: number | null; users: string; cta: string; href: string; featured?: boolean;
  features: string[]; note?: string;
};
/** Suggested pricing (INR / month, before GST). Annual = 2 months free. Plan names follow the panel's Starter / Growth / Enterprise. */
export const PLANS: Plan[] = [
  {
    id: "starter", name: "Starter", who: "For small teams moving off spreadsheets", monthly: 2499, users: "Up to 10 users", cta: "Start free trial", href: R.contact,
    features: ["Meta Lead Ads & campaigns", "Excel / CSV import", "Custom statuses & fields", "Follow-ups & overdue", "Call recordings on every lead", "Dashboard & reports"],
  },
  {
    id: "growth", name: "Growth", who: "For growing telecalling teams", monthly: 7999, users: "Up to 50 users", cta: "Start free trial", href: R.contact, featured: true,
    features: ["Everything in Starter", "WhatsApp inbox & email", "AI transcripts with your own Sarvam key", "AI-suggested status & notes", "Re-assign, transfer & duplicates", "Export leads", "Team hierarchy & custom roles"],
  },
  {
    id: "business", name: "Business", who: "For multi-branch operations", monthly: 17999, users: "Up to 150 users", cta: "Start free trial", href: R.contact,
    features: ["Everything in Growth", "Branches & regions", "Priority support"],
  },
  {
    id: "enterprise", name: "Enterprise", who: "For large teams with custom needs", monthly: null, users: "250+ users", cta: "Talk to us", href: R.contact,
    features: ["Everything in Business", "Connect your calling provider", "Data migration & onboarding", "Dedicated success manager", "Custom limits per branch", "Uptime commitment"],
  },
];

export const PLAN_TABLE: { group: string; rows: [string, ...(string | boolean)[]][] }[] = [
  { group: "Leads", rows: [
    ["Users", "10", "50", "150", "250+"],
    ["Meta Lead Ads (Facebook & Instagram)", true, true, true, true],
    ["Excel / CSV import & custom fields", true, true, true, true],
    ["Custom call statuses", true, true, true, true],
    ["Duplicate detection & merge", false, true, true, true],
    ["Re-assign & lead transfer", false, true, true, true],
  ]},
  { group: "Calls & AI", rows: [
    ["Call recordings on leads", true, true, true, true],
    ["AI transcripts (your own Sarvam key)", false, true, true, true],
    ["WhatsApp inbox & email (your own API)", false, true, true, true],
  ]},
  { group: "Team & reports", rows: [
    ["Dashboard with all filters", true, true, true, true],
    ["Export leads", false, true, true, true],
    ["Branches & regions", false, false, true, true],
    ["Custom roles", false, true, true, true],
    ["Support", "Email", "Email & chat", "Priority", "Dedicated manager"],
  ]},
];

export const FAQ = [
  { q: "Do I need Meta (Facebook/Instagram) ads to use LeadPilot?", a: "No. Meta Lead Ads sync is built in, but you can also import leads from Excel or CSV and add leads one by one. You can create campaigns for walk-ins, events or old data and link them to Meta later." },
  { q: "Can I use my own call statuses and fields?", a: "Yes. You decide the statuses (name, colour, icon), what the agent must fill for each one, and your own customer fields. Tabs, dashboards and reports follow them automatically. \u201cAll\u201d and \u201cNew\u201d stay fixed so every lead has a starting point." },
  { q: "Which languages can call transcripts handle?", a: "23 Indian languages including Hindi, English, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada and Malayalam. The language is detected per call, and mixed speech like Hinglish is handled in the same call." },
  { q: "How do call recordings reach the CRM?", a: "Calls through a connected calling provider or the Android app are matched to the lead automatically. You can also upload recordings — the phone number in the file name tells LeadPilot which lead it belongs to." },
  { q: "Can telecallers see each other's leads?", a: "No. Agents only see their own leads. Team leaders see their team. Admins see everything and manage settings, users and branches." },
  { q: "What happens to duplicate leads?", a: "Imports are checked before saving, and the Duplicates page shows numbers saved more than once. When you merge, calls, recordings and notes move to the lead you keep — nothing is lost." },
  { q: "Can I export my data?", a: "Yes. Export leads, calls, follow-ups or agent performance to Excel, CSV or PDF with the filters and columns you choose, or schedule the export every Monday." },
  { q: "Is my company's data kept separate?", a: "Yes. LeadPilot is multi-company: every company's leads, users and settings are kept separate." },
  { q: "Is there a free trial?", a: "Yes. Start a trial with your own leads, or open the live demo right now to click through every screen." },
];

export const FOOTER = [
  { title: "Product", links: [["Home", R.home], ["Features", R.features], ["Pricing", R.pricing], ["Live demo", R.demo]] },
  { title: "Modules", links: [["Lead capture", `${R.features}#capture`], ["Follow-ups", `${R.features}#followups`], ["Recordings & AI", `${R.features}#calls`], ["Reports", `${R.features}#reports`]] },
  { title: "For teams", links: [["How it works", R.how], ["Telecallers", `${R.how}#roles-view`], ["Team leaders", `${R.how}#roles-view`], ["Industries", `${R.home}#industries`]] },
  { title: "Help", links: [["FAQ", R.faq], ["Contact", R.contact], ["Get started", R.contact], ["Log in", R.demo]] },
];

/** questions shown on the pricing page */
export const PRICING_FAQ = [
  { q: "Is there a free trial?", a: "Yes. Start a trial with your own leads, or open the live demo right now to click through every screen with sample data." },
  { q: "How are users counted?", a: "Every person who logs in — admins, team leaders and telecallers — uses one seat. Deactivated users don't count, and their leads can be transferred to someone else." },
  { q: "Do WhatsApp, email and transcripts cost extra?", a: "You connect your own WhatsApp Business, email, Meta, calling and Sarvam accounts, so those companies bill you directly." },
  { q: "Can we change plans later?", a: "Yes. As your team grows you can move to a bigger plan — talk to us and we'll switch it for you." },
  { q: "Are prices inclusive of GST?", a: "No. Prices are in INR and GST is added on the invoice." },
];
