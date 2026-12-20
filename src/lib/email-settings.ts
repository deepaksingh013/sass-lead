"use client";

import { useSyncExternalStore } from "react";

/** Demo-only store for the company's email settings. Kept in localStorage so every screen sees the same settings. */

export type Provider = "google" | "microsoft";
export interface Mailbox { provider: Provider; email: string; status: "active" | "expired" }
export interface EmailSettings {
  domain: string;
  verified: boolean;
  fromLocal: string; // "sales" → sales@acmerealty.in
  displayFormat: string; // "{agent} · Acme Realty"
  allowPersonal: boolean;
  onDisconnect: "fallback" | "block";
  mailboxes: Record<string, Mailbox>; // key = agent name
}

export const FALLBACK_ADDRESS = "acme@mail.leadpilot.app";

const DEFAULTS: EmailSettings = {
  domain: "acmerealty.in",
  verified: true,
  fromLocal: "sales",
  displayFormat: "{agent} · Acme Realty",
  allowPersonal: true,
  onDisconnect: "fallback",
  mailboxes: {
    "Karan Mehta": { provider: "google", email: "karan@acmerealty.in", status: "active" },
    "Fatima Khan": { provider: "microsoft", email: "fatima@acmerealty.in", status: "expired" },
  },
};

const KEY = "lp_email_settings_v1";
const listeners = new Set<() => void>();
let cache: EmailSettings | null = null;

function read(): EmailSettings {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULTS;
  try {
    cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = DEFAULTS;
  }
  return cache!;
}

export function saveEmailSettings(patch: Partial<EmailSettings>) {
  cache = { ...read(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function useEmailSettings(): EmailSettings {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    read,
    () => DEFAULTS,
  );
}

export type SendFrom =
  | { via: "personal"; address: string; display: string; provider: Provider }
  | { via: "domain" | "fallback"; address: string; display: string; note?: string }
  | { via: "blocked"; address: null; display: string; note: string };

/** Which address an agent's email goes from: own mailbox → company domain → LeadPilot fallback. */
export function resolveFrom(s: EmailSettings, agent: string): SendFrom {
  const display = s.displayFormat.replaceAll("{agent}", agent);
  const box = s.mailboxes[agent];
  if (s.allowPersonal && box?.status === "active") return { via: "personal", address: box.email, display: agent, provider: box.provider };
  const brokenBox = s.allowPersonal && box?.status === "expired";
  if (brokenBox && s.onDisconnect === "block") {
    return { via: "blocked", address: null, display: agent, note: "Your Gmail/Outlook is disconnected. Reconnect it to send emails." };
  }
  const note = brokenBox ? "Your mailbox is disconnected, so this goes from the company ID." : undefined;
  if (s.verified) return { via: "domain", address: `${s.fromLocal}@${s.domain}`, display, note };
  return { via: "fallback", address: FALLBACK_ADDRESS, display, note: note ?? "Company domain not connected yet. Using LeadPilot's address." };
}
