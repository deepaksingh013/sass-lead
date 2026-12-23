"use client";

import { useSyncExternalStore } from "react";

/**
 * Support tickets: client users (admin, team leader, telecaller) raise them, the LeadPilot Super Admin answers.
 * Demo only: kept in this browser's localStorage (screenshots are shrunk first). The real app saves them in the
 * database and the images in file storage.
 */
export type TicketStatus = "Open" | "In progress" | "Waiting for client" | "Resolved";
export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export const TICKET_STATUSES: TicketStatus[] = ["Open", "In progress", "Waiting for client", "Resolved"];
export const PRIORITIES: { value: TicketPriority; hint: string }[] = [
  { value: "Low", hint: "A question or a small thing" },
  { value: "Medium", hint: "Something is not working right" },
  { value: "High", hint: "The team's work is slowed down" },
  { value: "Urgent", hint: "Work has stopped or leads are being lost" },
];
export const CATEGORIES = [
  "Leads not coming in (Meta)", "Import / Excel", "Leads, statuses & follow-ups", "Call recordings & transcripts",
  "WhatsApp & email", "Users, login & access", "Reports & dashboard", "Billing & plan", "New feature request", "Something else",
];
/** The client company of the logged-in (demo) users. */
export const MY_COMPANY = "Acme Realty Pvt Ltd";
/** All tickets go to the platform owner for now. */
export const ASSIGNEE = "Super Admin";
export const SUPPORT_NAME = "LeadPilot Support";

export interface TicketFile { name: string; size: number; url?: string; w?: number; h?: number }
export interface TicketMsg { id: string; from: "client" | "support"; who: string; text: string; at: string; files?: TicketFile[] }
export interface Ticket {
  id: string;
  client: string;
  by: { name: string; role: string; email: string };
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  /** page of the CRM where it happened */
  page: string;
  /** lead it is about (name or phone), if any */
  lead?: string;
  /** browser and screen, filled in automatically */
  device?: string;
  assignee: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  msgs: TicketMsg[];
  clientSeenAt?: string;
  supportSeenAt?: string;
}

const t = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).toISOString();
const ACME = MY_COMPANY;
const RAHUL = { name: "Rahul Kapoor", role: "Admin", email: "admin@acmerealty.in" };
const PRIYA = { name: "Priya Sharma", role: "Telecaller", email: "priya@acmerealty.in" };

const SEED: Ticket[] = [
  {
    id: "#4823", client: ACME, by: PRIYA, subject: "Follow-up reminder came 2 hours late", category: "Leads, statuses & follow-ups", priority: "Medium", status: "Open",
    page: "Follow-ups", lead: "Anita Rao · 97xxxx8820", device: "Chrome 131 on Android · 412×915", assignee: ASSIGNEE, createdAt: t(23, 17, 40), updatedAt: t(23, 17, 40),
    msgs: [{ id: "m1", from: "client", who: PRIYA.name, at: t(23, 17, 40), text: "I set a call back for Anita Rao at 3:00 PM but the reminder came at 5:05 PM. Customer was already angry when I called." }],
  },
  {
    id: "#4822", client: ACME, by: RAHUL, subject: "Diwali Campaign form leads stopped coming", category: "Leads not coming in (Meta)", priority: "High", status: "Resolved",
    page: "Meta Lead Ads", device: "Chrome 131 on Windows · 1536×864", assignee: ASSIGNEE, createdAt: t(21, 10, 5), updatedAt: t(21, 12, 30), resolvedAt: t(21, 12, 30), clientSeenAt: t(21, 13, 0), supportSeenAt: t(21, 10, 20),
    msgs: [
      { id: "m1", from: "client", who: RAHUL.name, at: t(21, 10, 5), text: "Since yesterday evening no leads are coming from the Diwali Campaign 2026 form. Ads are running and Meta shows 40+ leads." },
      { id: "m2", from: "support", who: SUPPORT_NAME, at: t(21, 10, 25), text: "Checking now. The Facebook Page token for “Acme Realty” has expired." },
      { id: "m3", from: "support", who: SUPPORT_NAME, at: t(21, 12, 30), text: "Fixed. We reconnected the Page and pulled the 43 missed leads. They are in All Leads now, marked New." },
    ],
  },
  {
    id: "#4821", client: "Nova Insurance", by: { name: "Sameer Joshi", role: "Admin", email: "sameer@novainsure.in" }, subject: "Recordings missing for 6 agents", category: "Call recordings & transcripts", priority: "High", status: "In progress",
    page: "Call Logs & Recordings", device: "Edge 131 on Windows · 1366×768", assignee: ASSIGNEE, createdAt: t(23, 11, 15), updatedAt: t(23, 11, 50), supportSeenAt: t(23, 11, 50),
    msgs: [
      { id: "m1", from: "client", who: "Sameer Joshi", at: t(23, 11, 15), text: "Since yesterday recordings are not coming for 6 agents on the mobile app." },
      { id: "m2", from: "support", who: SUPPORT_NAME, at: t(23, 11, 50), text: "Checking. It looks like the recorder permission was turned off after an Android update. We are sending the agents a fix." },
    ],
  },
  {
    id: "#4819", client: "Skyline Motors", by: { name: "Rohit Malhotra", role: "Admin", email: "rohit@skylinemotors.in" }, subject: "Unable to log in after password reset", category: "Users, login & access", priority: "Urgent", status: "Open",
    page: "Login", device: "Safari 18 on iPhone · 390×844", assignee: ASSIGNEE, createdAt: t(23, 9, 20), updatedAt: t(23, 9, 20),
    msgs: [{ id: "m1", from: "client", who: "Rohit Malhotra", at: t(23, 9, 20), text: "I reset my password but the account still says locked. My whole team is waiting for leads to be assigned." }],
  },
  {
    id: "#4815", client: ACME, by: RAHUL, subject: "Marathi calls transcribed in Hindi", category: "Call recordings & transcripts", priority: "Medium", status: "Waiting for client",
    page: "Call Logs & Recordings", device: "Chrome 131 on Windows · 1536×864", assignee: ASSIGNEE, createdAt: t(20, 16, 0), updatedAt: t(22, 11, 10), clientSeenAt: t(20, 16, 0), supportSeenAt: t(22, 11, 10),
    msgs: [
      { id: "m1", from: "client", who: RAHUL.name, at: t(20, 16, 0), text: "Some Marathi calls show the transcript in Hindi." },
      { id: "m2", from: "support", who: SUPPORT_NAME, at: t(22, 11, 10), text: "Thanks Rahul. Can you share 2 call IDs (or a screenshot of the call page) where this happened? We will check the language setting for those calls." },
    ],
  },
  {
    id: "#4810", client: "GreenLeaf Solar", by: { name: "Pallavi Joshi", role: "Admin", email: "pallavi@greenleafsolar.in" }, subject: "Need 10 more seats", category: "Billing & plan", priority: "Low", status: "Resolved",
    page: "Users", device: "Chrome 131 on macOS · 1440×900", assignee: ASSIGNEE, createdAt: t(18, 12, 0), updatedAt: t(18, 15, 30), resolvedAt: t(18, 15, 30), clientSeenAt: t(18, 16, 0), supportSeenAt: t(18, 12, 10),
    msgs: [
      { id: "m1", from: "client", who: "Pallavi Joshi", at: t(18, 12, 0), text: "Please add 10 seats to our plan." },
      { id: "m2", from: "support", who: SUPPORT_NAME, at: t(18, 15, 30), text: "Done. 10 seats added; the new total is 60 users." },
    ],
  },
];

const KEY = "lp_tickets_v1";
const listeners = new Set<() => void>();
let cache: Ticket[] | null = null;

function read(): Ticket[] {
  if (cache) return cache;
  if (typeof window === "undefined") return SEED;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? SEED; } catch { cache = SEED; }
  return cache!;
}
/** Returns false when the browser storage is full (too many big screenshots in the demo). */
function save(list: Ticket[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return false; }
  cache = list;
  listeners.forEach((l) => l());
  return true;
}
const now = () => new Date().toISOString();
const nextId = (list: Ticket[]) => `#${Math.max(4800, ...list.map((x) => Number(x.id.replace(/\D/g, "")) || 0)) + 1}`;
const mid = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export type NewTicket = Pick<Ticket, "client" | "by" | "subject" | "category" | "priority" | "page" | "lead" | "device"> & { text: string; files: TicketFile[] };

/** Client raises a ticket. Returns the new ticket, or null if it could not be saved. */
export function raiseTicket(n: NewTicket): Ticket | null {
  const list = read();
  const at = now();
  const tk: Ticket = {
    id: nextId(list), client: n.client, by: n.by, subject: n.subject.trim(), category: n.category, priority: n.priority, status: "Open",
    page: n.page, lead: n.lead?.trim() || undefined, device: n.device, assignee: ASSIGNEE, createdAt: at, updatedAt: at, clientSeenAt: at,
    msgs: [{ id: mid(), from: "client", who: n.by.name, at, text: n.text.trim(), files: n.files.length ? n.files : undefined }],
  };
  return save([tk, ...list]) ? tk : null;
}

/**
 * Add a reply. Client reply → back to "Open" (support must look). Support reply → "In progress" if it was Open,
 * or "Resolved" when resolve is set.
 */
export function replyTicket(id: string, from: "client" | "support", who: string, text: string, files: TicketFile[] = [], resolve = false): boolean {
  const at = now();
  return save(read().map((tk) => {
    if (tk.id !== id) return tk;
    const status: TicketStatus = resolve ? "Resolved" : from === "client" ? "Open" : tk.status === "Open" ? "In progress" : tk.status;
    return {
      ...tk, status, updatedAt: at, resolvedAt: status === "Resolved" ? at : undefined,
      msgs: [...tk.msgs, { id: mid(), from, who, text: text.trim(), at, files: files.length ? files : undefined }],
      // "seen" belongs to the person who raised it (an admin replying on a teammate's ticket doesn't mark it read for them)
      ...(from === "support" ? { supportSeenAt: at } : who === tk.by.name ? { clientSeenAt: at } : {}),
    };
  }));
}

export function updateTicket(id: string, patch: Partial<Pick<Ticket, "status" | "priority">>) {
  const at = now();
  save(read().map((tk) => (tk.id === id ? { ...tk, ...patch, updatedAt: at, resolvedAt: (patch.status ?? tk.status) === "Resolved" ? tk.resolvedAt ?? at : undefined } : tk)));
}

/** Remember that this side has read the ticket (clears the "new reply" dot). */
export function markTicketSeen(id: string, side: "client" | "support") {
  const list = read();
  const tk = list.find((x) => x.id === id);
  if (!tk) return;
  const key = side === "client" ? "clientSeenAt" : "supportSeenAt";
  const last = lastFrom(tk, side === "client" ? "support" : "client");
  if (!last || (tk[key] && tk[key]! >= last)) return;
  // never older than the last message, even if the computer clock is behind (or it would ask again forever)
  const at = now() > last ? now() : last;
  save(list.map((x) => (x.id === id ? { ...x, [key]: at } : x)));
}

export const lastFrom = (tk: Ticket, from: "client" | "support") => [...tk.msgs].reverse().find((m) => m.from === from)?.at;
/** Support replied after the client last looked. */
export const newForClient = (tk: Ticket) => { const l = lastFrom(tk, "support"); return !!l && (!tk.clientSeenAt || l > tk.clientSeenAt); };
/** Client wrote after support last looked. */
export const newForSupport = (tk: Ticket) => { const l = lastFrom(tk, "client"); return !!l && (!tk.supportSeenAt || l > tk.supportSeenAt); };

export function useTickets(): Ticket[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => SEED);
}

export { whenText } from "./when";
export const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/** e.g. "Chrome 131 on Windows · 1536×864" (sent with the ticket so support knows the setup) */
export function deviceText() {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const browser = /Edg\/(\d+)/.exec(ua) ? `Edge ${/Edg\/(\d+)/.exec(ua)![1]}` : /Chrome\/(\d+)/.exec(ua) ? `Chrome ${/Chrome\/(\d+)/.exec(ua)![1]}`
    : /Firefox\/(\d+)/.exec(ua) ? `Firefox ${/Firefox\/(\d+)/.exec(ua)![1]}` : /Version\/(\d+).*Safari/.exec(ua) ? `Safari ${/Version\/(\d+)/.exec(ua)![1]}` : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return `${browser}${os ? ` on ${os}` : ""} · ${window.innerWidth}×${window.innerHeight}`;
}

/**
 * Turn a picked / pasted / dropped image into an attachment: shrunk to at most 1400 px and saved as JPEG,
 * so a full-screen screenshot is ~150 KB instead of a few MB.
 */
export async function imageToFile(file: File): Promise<TicketFile> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const url = c.toDataURL("image/jpeg", 0.82);
  const base = (file.name && file.name !== "image.png" ? file.name : `screenshot-${new Date().toTimeString().slice(0, 8).replace(/:/g, "")}`).replace(/\.\w+$/, "");
  return { name: `${base}.jpg`, size: Math.round((url.length - 23) * 0.75), url, w: c.width, h: c.height };
}
