"use client";

import { useSyncExternalStore } from "react";

/** Demo-only: the client's own WhatsApp Business account. The token itself is never kept in the browser, only its last 4 characters. */
export interface WhatsAppApi { number: string; phoneId: string; wabaId: string; last4: string; at: string }
const KEY = "lp_whatsapp_api_v1";
const listeners = new Set<() => void>();
let cache: WhatsAppApi | null | undefined;
const read = () => {
  if (cache === undefined) { try { cache = JSON.parse(localStorage.getItem(KEY) ?? "null") as WhatsAppApi | null; } catch { cache = null; } }
  return cache ?? null;
};
export function saveWhatsAppApi(v: WhatsAppApi | null) {
  cache = v;
  if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
/** undefined while the page is still loading */
export const useWhatsAppApi = (): WhatsAppApi | null | undefined => useSyncExternalStore<WhatsAppApi | null | undefined>((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, read, () => undefined);
