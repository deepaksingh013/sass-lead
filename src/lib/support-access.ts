"use client";

import { useSyncExternalStore } from "react";
export { IMP_COOKIE, impCookie, parseImp } from "./imp-cookie";

/* ---------------------------------------------------------------------------
 * Support access ("Login as"). Rules:
 *  1. The client's admin turns it on, for a fixed time.          → Grant
 *  2. Written in the Terms (shown on the grant card).
 *  3. Every session is logged: who, when, why, pages opened.     → Session
 *  4. View only by default; edit only if the client allows it.   → Grant.mode
 *  5. A banner shows during the session and the client admin is told.
 * ------------------------------------------------------------------------- */

export type AccessMode = "view" | "edit";
export interface Grant { clientId: string; mode: AccessMode; until: string; by: string; at: string }
export interface AccessRequest { clientId: string; reason: string; at: string }
export interface Session {
  id: string;
  clientId: string;
  clientName: string;
  by: string;
  reason: string;
  mode: AccessMode;
  start: string;
  /** ends by itself at this time */
  until?: string;
  end?: string;
  /** pages opened during the session */
  pages: string[];
  /** things that were stopped because the session is view-only */
  blocked: string[];
  endedBy?: string;
}
interface Store { grants: Grant[]; requests: AccessRequest[]; sessions: Session[] }

export const SUPPORT_TERMS = "LeadPilot Terms of Service §7 — Support access";
export const DURATIONS: { value: string; label: string; ms: number }[] = [
  { value: "1h", label: "1 hour", ms: 36e5 },
  { value: "24h", label: "24 hours", ms: 864e5 },
  { value: "7d", label: "7 days", ms: 7 * 864e5 },
];

const iso = (ms: number) => new Date(ms).toISOString();
const DAY = 864e5;
function seed(): Store {
  const now = Date.now();
  return {
    grants: [],
    requests: [],
    sessions: [
      { id: "s-102", clientId: "acme-realty-pvt-ltd", clientName: "Acme Realty Pvt Ltd", by: "Super Admin", reason: "Direct login", mode: "view", start: iso(now - 3 * DAY), end: iso(now - 3 * DAY + 18 * 6e4), pages: ["/dashboard", "/setup/lead-sources", "/leads"], blocked: [], endedBy: "Super Admin" },
      { id: "s-101", clientId: "nova-insurance", clientName: "Nova Insurance", by: "Super Admin", reason: "Direct login", mode: "view", start: iso(now - 2 * 36e5), end: iso(now - 2 * 36e5 + 25 * 6e4), pages: ["/dashboard", "/reports"], blocked: ["Export"], endedBy: "Super Admin" },
    ],
  };
}

const KEY = "lp_support_access_v1";
const listeners = new Set<() => void>();
let cache: Store | null = null;
const EMPTY: Store = { grants: [], requests: [], sessions: [] };
function read(): Store {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? seed(); } catch { cache = seed(); }
  return cache!;
}
function save(next: Store) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* full */ }
  listeners.forEach((l) => l());
}
export function useSupportAccess(): Store {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => EMPTY);
}

/** the client's grant, if it is still running */
export function activeGrant(st: Store, clientId: string): Grant | undefined {
  const g = st.grants.find((x) => x.clientId === clientId);
  return g && new Date(g.until).getTime() > Date.now() ? g : undefined;
}
export const openSession = (st: Store, clientId: string) => st.sessions.find((s) => s.clientId === clientId && !s.end);

/* ---- client side (their admin) ---- */
export function grantAccess(clientId: string, mode: AccessMode, durationMs: number, by: string) {
  const st = read(); const now = Date.now();
  save({
    ...st,
    grants: [...st.grants.filter((g) => g.clientId !== clientId), { clientId, mode, until: iso(now + durationMs), by, at: iso(now) }],
    requests: st.requests.filter((r) => r.clientId !== clientId),
  });
}
/** turn it off now; a running session ends at once */
export function revokeAccess(clientId: string, by: string) {
  const st = read(); const now = iso(Date.now());
  save({
    ...st,
    grants: st.grants.filter((g) => g.clientId !== clientId),
    sessions: st.sessions.map((s) => (s.clientId === clientId && !s.end ? { ...s, end: now, endedBy: by } : s)),
  });
}
export function declineRequest(clientId: string) {
  const st = read(); save({ ...st, requests: st.requests.filter((r) => r.clientId !== clientId) });
}

/* ---- LeadPilot side ---- */
export function requestAccess(clientId: string, reason: string) {
  const st = read();
  save({ ...st, requests: [...st.requests.filter((r) => r.clientId !== clientId), { clientId, reason, at: iso(Date.now()) }] });
}
/** Super Admin opens the client's panel straight away; logged, with a banner, ends by itself after 8 hours */
export const SESSION_MS = 8 * 36e5;
export function startSession(clientId: string, clientName: string): Session {
  const st = read(); const now = Date.now();
  const s: Session = { id: `s-${now.toString(36)}`, clientId, clientName, by: "Super Admin", reason: "Direct login", mode: "edit", start: iso(now), until: iso(now + SESSION_MS), pages: [], blocked: [] };
  save({ ...st, sessions: [s, ...st.sessions.map((x) => (x.clientId === clientId && !x.end ? { ...x, end: iso(now), endedBy: "New session" } : x))] });
  return s;
}
export function endSession(id: string, by = "Super Admin") {
  const st = read();
  save({ ...st, sessions: st.sessions.map((s) => (s.id === id && !s.end ? { ...s, end: iso(Date.now()), endedBy: by } : s)) });
}
export function logPage(id: string, path: string) {
  const st = read(); const s = st.sessions.find((x) => x.id === id);
  if (!s || s.end || s.pages[s.pages.length - 1] === path) return;
  save({ ...st, sessions: st.sessions.map((x) => (x.id === id ? { ...x, pages: [...x.pages, path] } : x)) });
}
export function logBlocked(id: string, what: string) {
  const st = read();
  save({ ...st, sessions: st.sessions.map((x) => (x.id === id ? { ...x, blocked: [...x.blocked, what].slice(-50) } : x)) });
}

/** "2h 15m" */
export function leftText(untilIso: string) {
  const ms = new Date(untilIso).getTime() - Date.now();
  if (ms <= 0) return "ended";
  const m = Math.round(ms / 6e4); const d = Math.floor(m / 1440); const h = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
}
/** "18 min" */
export function lengthText(s: Session) {
  const m = Math.max(1, Math.round(((s.end ? new Date(s.end).getTime() : Date.now()) - new Date(s.start).getTime()) / 6e4));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}

/** current state, outside React (timers, click guards) */
export const getSupportAccess = () => read();
