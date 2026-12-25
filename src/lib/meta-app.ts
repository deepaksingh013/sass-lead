"use client";

import { useSyncExternalStore } from "react";

/** Demo-only: the client's own Meta app. The app secret is never kept in the browser, only its last 4 characters. */
export interface MetaApp { appId: string; last4: string; verifyToken: string }
const KEY = "lp_meta_app_v1";
const listeners = new Set<() => void>();
let cache: MetaApp | null | undefined;
const read = () => {
  if (cache === undefined) { try { cache = JSON.parse(localStorage.getItem(KEY) ?? "null") as MetaApp | null; } catch { cache = null; } }
  return cache ?? null;
};
export function saveMetaApp(v: MetaApp | null) {
  cache = v;
  if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
/** undefined while the page is still loading */
export const useMetaApp = (): MetaApp | null | undefined => useSyncExternalStore<MetaApp | null | undefined>((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, read, () => undefined);

/** the client pastes this in Meta, Meta sends it back so we know the call is real */
export const newVerifyToken = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
const BASE = "https://api.leadpilot.app/api/v1";
export const META_WEBHOOK = `${BASE}/webhooks/meta/acme-k9f2`; // different for every client
export const META_REDIRECT = `${BASE}/meta/callback`;
