"use client";

import { useSyncExternalStore } from "react";
import { NEXT, followUpAt, type FollowUp } from "./lead-meta";

/**
 * Demo-only store for the next follow-up of every lead. NEXT (lead-meta.ts) has the demo ones; those set in the app
 * (All Leads, lead popup, Update, Follow-ups, Overdue) are kept in localStorage: lead id → time, or null when removed.
 */
type FollowUps = Record<string, FollowUp>;
const KEY = "lp_follow_ups_v1";
const listeners = new Set<() => void>();
let saved: Record<string, number | null> | null = null;
let now: FollowUps = NEXT;

const fromTs = (ts: number) => followUpAt(Math.floor(ts / 1440), Math.floor((ts % 1440) / 60), ts % 60);
function build() {
  const m = { ...NEXT };
  for (const [id, ts] of Object.entries(saved ?? {})) { if (ts === null) delete m[id]; else m[id] = fromTs(ts); }
  now = m;
}
/** all follow-ups as they are now (in a component use useFollowUps) */
export function followUps(): FollowUps {
  if (!saved && typeof window !== "undefined") {
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number | null>; } catch { saved = {}; }
    if (Object.keys(saved).length) build();
  }
  return now;
}
/** Set the next follow-up of these leads; null removes it. */
export function setFollowUp(ids: string | string[], f: FollowUp | null) {
  followUps();
  saved = { ...saved, ...Object.fromEntries([ids].flat().map((id) => [id, f?.ts ?? null])) };
  build();
  localStorage.setItem(KEY, JSON.stringify(saved));
  listeners.forEach((l) => l());
}
/** lead id → next follow-up; redraws when one changes */
export const useFollowUps = (): FollowUps => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, followUps, () => NEXT);

const pad = (n: number) => String(n).padStart(2, "0");
/** "2026-12-22T11:00" ↔ follow-up (days are counted from 1 December 2026, see lead-meta.ts) */
export function followUpFrom(input: string): FollowUp | null {
  const x = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(input);
  if (!x || Number(x[1]) < 2026) return null;
  return followUpAt(Math.round((new Date(+x[1], +x[2] - 1, +x[3]).getTime() - new Date(2026, 10, 30).getTime()) / 864e5), +x[4], +x[5]);
}
export function followUpInput(f: FollowUp): string {
  const d = new Date(2026, 11, f.day), m = f.ts % 1440;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
