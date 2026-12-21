"use client";

import { useSyncExternalStore } from "react";
import { LEAD_EMAILS, type Lead } from "./data";

/**
 * Demo-only store for leads added from Import (or by hand). Kept in localStorage so they
 * show up in All Leads. The real app writes them to the database.
 */
export interface ImportBatch { id: string; file: string; campaign: string; count: number; when: string; ids: string[] }
interface Store { leads: Lead[]; emails: Record<string, string>; batches: ImportBatch[] }
const EMPTY: Store = { leads: [], emails: {}, batches: [] };
const KEY = "lp_imported_leads_v1";
const listeners = new Set<() => void>();
let cache: Store | null = null;

function read(): Store {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try { cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { cache = EMPTY; }
  Object.assign(LEAD_EMAILS, cache!.emails);
  return cache!;
}
function save(next: Store) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  Object.assign(LEAD_EMAILS, next.emails);
  listeners.forEach((l) => l());
}

/** Add leads (newest first). Returns their ids, for Undo. */
export function addImportedLeads(leads: Lead[], emails: Record<string, string>, batch?: { file: string; campaign: string }) {
  const st = read();
  const when = new Date().toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const batches = batch ? [{ id: `b-${Date.now().toString(36)}`, ...batch, count: leads.length, when, ids: leads.map((l) => l.id) }, ...st.batches].slice(0, 8) : st.batches;
  save({ leads: [...leads, ...st.leads], emails: { ...st.emails, ...emails }, batches });
  return leads.map((l) => l.id);
}
export function removeImportedLeads(ids: string[]) {
  const st = read();
  save({ ...st, batches: st.batches.filter((b) => !b.ids.every((id) => ids.includes(id))), leads: st.leads.filter((l) => !ids.includes(l.id)), emails: Object.fromEntries(Object.entries(st.emails).filter(([id]) => !ids.includes(id))) });
}
export function useImportedLeads(): Lead[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => read().leads, () => EMPTY.leads);
}
export function useImportBatches(): ImportBatch[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => read().batches ?? EMPTY.batches, () => EMPTY.batches);
}
