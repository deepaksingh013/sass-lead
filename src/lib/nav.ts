import { AtSign, ClipboardList, Mail, Infinity as MetaIcon, AlarmClock, ArrowLeftRight, BarChart3, Building2, CloudUpload, Copy, FileAudio, HeartPulse, Inbox, KeyRound, LayoutDashboard, LayoutGrid, LifeBuoy, ListChecks, Megaphone, MessageCircle, Mic, Network, PhoneCall, Plug, RefreshCw, ScrollText, Settings, ShieldCheck, Tags, ToggleRight, Upload, UserCog, Users, CalendarClock, type LucideIcon } from "lucide-react";
import type { Role } from "./auth";
import { NEXT } from "./lead-meta";

const OVERDUE_COUNT = Object.values(NEXT).filter((n) => n.overdue).length;

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  count?: number;
  /** colour of the count: red = needs action now */
  tone?: "red" | "blue" | "green" | "amber";
  roles?: Role[]; // if omitted: admin + tl
}
export interface NavSection {
  title: string;
  items: NavItem[];
  /** can be folded away (open unless set false) */
  collapsible?: boolean;
  defaultOpen?: boolean;
}

const ALL: Role[] = ["admin", "tl", "agent"];
const DUE_TODAY = Object.values(NEXT).filter((n) => n.today).length;

/** Most-used first: today's work, then leads, then the rest. Settings start folded. */
export const CLIENT_NAV: NavSection[] = [
  {
    title: "Today",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ALL },
      { label: "Follow-ups", href: "/follow-ups", icon: CalendarClock, count: DUE_TODAY, tone: "blue", roles: ALL },
      { label: "Overdue Leads", href: "/overdue", icon: AlarmClock, count: OVERDUE_COUNT, tone: "red", roles: ALL },
      { label: "WhatsApp Inbox", href: "/whatsapp", icon: MessageCircle, count: 9, tone: "green", roles: ALL },
    ],
  },
  {
    title: "Leads",
    collapsible: true,
    items: [
      { label: "All Leads", href: "/leads", icon: Users },
      { label: "My Leads", href: "/my-leads", icon: ListChecks, roles: ["agent"] },
      { label: "Campaigns", href: "/campaigns", icon: Megaphone },
      { label: "Import Leads", href: "/import", icon: Upload },
      { label: "Re-assign Leads", href: "/leads/reassign", icon: RefreshCw },
      { label: "Lead Transfer", href: "/transfer", icon: ArrowLeftRight },
      { label: "Duplicate Leads", href: "/duplicates", icon: Copy, count: 535, tone: "amber" },
    ],
  },
  {
    title: "Calls & Email",
    collapsible: true,
    items: [
      { label: "Call Logs & Recordings", href: "/calls", icon: PhoneCall },
      { label: "Upload Recordings", href: "/uploads", icon: FileAudio, roles: ALL },
      { label: "Email", href: "/email", icon: Mail, roles: ALL },
    ],
  },
  {
    title: "Team & Reports",
    collapsible: true,
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Users", href: "/users", icon: UserCog, roles: ["admin"] },
      { label: "Team Hierarchy", href: "/hierarchy", icon: Network },
      { label: "Branches", href: "/branches", icon: Building2, roles: ["admin"] },
    ],
  },
  {
    title: "Help",
    items: [
      { label: "Support Tickets", href: "/support", icon: LifeBuoy, roles: ALL },
    ],
  },
  {
    title: "Settings",
    collapsible: true,
    defaultOpen: false,
    items: [
      { label: "Call Statuses", href: "/setup/statuses", icon: Tags, roles: ["admin"] },
      { label: "Customer Fields", href: "/setup/fields", icon: ClipboardList, roles: ["admin"] },
      { label: "Meta Lead Ads", href: "/setup/lead-sources", icon: MetaIcon, roles: ["admin"] },
      { label: "Roles & Hierarchy", href: "/setup/roles", icon: ShieldCheck, roles: ["admin"] },
      { label: "Email Settings", href: "/setup/email", icon: AtSign, roles: ["admin"] },
      { label: "Calling Settings", href: "/setup/calling", icon: Settings, roles: ["admin"] },
      { label: "Connect Provider", href: "/setup/calling/connect", icon: Plug, roles: ["admin"] },
      { label: "Transcription Settings", href: "/setup/transcription", icon: Mic, roles: ["admin"] },
      { label: "Meta App", href: "/setup/meta-app", icon: MetaIcon, roles: ["admin"] },
      { label: "Email API", href: "/setup/email-api", icon: Mail, roles: ["admin"] },
      { label: "WhatsApp API", href: "/setup/whatsapp", icon: MessageCircle, roles: ["admin"] },
      { label: "Sarvam API Key", href: "/setup/keys", icon: KeyRound, roles: ["admin"] },
    ],
  },
];

export const SUPER_NAV: NavSection[] = [
  {
    title: "Platform",
    items: [
      { label: "Dashboard", href: "/super", icon: LayoutDashboard },
      { label: "Clients / Tenants", href: "/super/clients", icon: Building2 },
      { label: "Setup Requests", href: "/super/requests", icon: Inbox },
      { label: "Client Health", href: "/super/health", icon: HeartPulse },
      { label: "Client Features", href: "/super/features", icon: ToggleRight },
      { label: "Manual Upload", href: "/super/manual-upload", icon: CloudUpload },
      { label: "Transcription", href: "/super/ai", icon: Mic },
      { label: "Global Users", href: "/super/users", icon: Users },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Audit Logs", href: "/super/audit", icon: ScrollText },
      { label: "Support Tickets", href: "/super/tickets", icon: LifeBuoy },
      { label: "Settings", href: "/super/settings", icon: Settings },
      { label: "All Screens Index", href: "/screens", icon: LayoutGrid },
    ],
  },
];

export function visible(item: NavItem, role: Role): boolean {
  return (item.roles ?? ["admin", "tl"]).includes(role);
}

/** Map of every screen in the spec PDF → route, for the index page. */
export const SCREEN_INDEX: { group: string; color: string; items: [number, string, string][] }[] = [
  {
    group: "Call Recording & Sarvam Transcription",
    color: "#4ade80",
    items: [
      [5, "Call Recording & Transcript", "/calls/c1"],
      [10, "Call Logs & Recordings", "/calls"],
      [13, "Transcription Settings", "/setup/transcription"],
      [14, "Your Own Sarvam API Key", "/setup/keys"],
      [15, "Connect Calling Provider", "/setup/calling/connect"],
      [16, "Calling Settings", "/setup/calling"],
      [20, "Manual Upload — Super Admin", "/super/manual-upload"],
      [22, "Manual Upload — Agent Web", "/my-leads"],
      [25, "Upload Recordings — match by number", "/uploads"],
    ],
  },
  {
    group: "Daily Work",
    color: "#facc15",
    items: [
      [26, "Dashboard", "/dashboard"],
      [28, "Campaigns", "/campaigns"],
      [29, "Campaign Leads", "/campaigns/skyline-fb"],
      [30, "Recordings Popup", "/campaigns/skyline-fb?open=recordings"],
      [31, "Update Lead Popup", "/campaigns/skyline-fb?open=update"],
      [32, "All Leads — One Table", "/leads"],
      [33, "All Leads — Assign One", "/leads?open=assign-one"],
      [34, "All Leads — Assign Many", "/leads?open=assign-many"],
      [35, "All Leads — View Transcript", "/leads?open=transcript"],
      [36, "All Leads — Transfer to Campaign", "/leads?open=transfer"],
      [37, "All Leads — Result & Undo", "/leads?open=result"],
      [38, "All Leads — Rules & APIs", "/leads/rules"],
      [39, "Re-assign from Any Status", "/leads/reassign"],
      [40, "Lead Detail", "/leads/ravi-kulkarni"],
    ],
  },
  {
    group: "Leads, Team & Reports",
    color: "#60a5fa",
    items: [
      [43, "Lead Sources — Meta Lead Ads", "/setup/lead-sources"],
      [44, "Import Leads", "/import"],
      [46, "Assign Leads Popup", "/campaigns/skyline-fb?open=assign"],
      [47, "Duplicate Leads", "/duplicates"],
      [48, "Transfer Leads Popup", "/campaigns/skyline-fb?open=transfer"],
      [49, "Lead Transfer", "/transfer"],
      [50, "Overdue Leads", "/overdue"],
      [51, "Follow-ups", "/follow-ups"],
      [53, "WhatsApp Inbox", "/whatsapp"],
      [55, "Branches & Branch Teams", "/branches"],
      [56, "Team Hierarchy", "/hierarchy"],
      [57, "Users & Lead Transfer", "/users"],
      [59, "Reports", "/reports"],
      [74, "Support Tickets — raise a ticket", "/support"],
    ],
  },
  {
    group: "Setup & Platform",
    color: "#f472b6",
    items: [
      [61, "Roles & Hierarchy", "/setup/roles"],
      [62, "Call Statuses", "/setup/statuses"],
      [71, "Customer Fields", "/setup/fields"],
      [69, "Email Settings (company ID / Gmail / Outlook)", "/setup/email"],
      [70, "Email Inbox & Compose", "/email"],
      [64, "Super Admin Dashboard", "/super"],
      [65, "Add / Edit Client", "/super/clients"],
      [66, "Client Features", "/super/features"],
      [67, "Transcription Engine", "/super/ai"],
      [68, "Client Health", "/super/health"],
      [72, "Setup Requests (website form)", "/super/requests"],
      [73, "Support Tickets — Super Admin", "/super/tickets"],
    ],
  },
];
