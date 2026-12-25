"use client";

import { useSyncExternalStore } from "react";

/** Demo-only store for the company's email settings. Kept in localStorage so every screen sees the same settings. */

export type Provider = "google" | "microsoft";
export interface Mailbox { provider: Provider; email: string; status: "active" | "expired" }
export type EmailApiKind = "smtp" | "sendgrid" | "ses";
export const EMAIL_APIS: Record<EmailApiKind, string> = { smtp: "SMTP", sendgrid: "SendGrid", ses: "Amazon SES" };
/** The password / key itself is never kept in the browser, only its last 4 characters. */
export interface EmailApi { kind: EmailApiKind; from: string; last4: string; host?: string; port?: string; user?: string; region?: string }
export interface EmailSettings {
  /** the client's own email service (Setup → Email API); without it only agents' own mailboxes can send */
  api: EmailApi | null;
  displayFormat: string; // "{agent} · Acme Realty"
  allowPersonal: boolean;
  onDisconnect: "fallback" | "block";
  mailboxes: Record<string, Mailbox>; // key = agent name
}

const DEFAULTS: EmailSettings = {
  api: { kind: "smtp", from: "sales@acmerealty.in", last4: "x7Kd", host: "smtp.zoho.in", port: "587", user: "sales@acmerealty.in" },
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
  | { via: "domain"; address: string; display: string; note?: string }
  | { via: "blocked"; address: null; display: string; note: string };

/** Which address an agent's email goes from: own mailbox → the company's own email API. */
export function resolveFrom(s: EmailSettings, agent: string): SendFrom {
  const display = s.displayFormat.replaceAll("{agent}", agent);
  const box = s.mailboxes[agent];
  if (s.allowPersonal && box?.status === "active") return { via: "personal", address: box.email, display: agent, provider: box.provider };
  const brokenBox = s.allowPersonal && box?.status === "expired";
  if (brokenBox && s.onDisconnect === "block") {
    return { via: "blocked", address: null, display: agent, note: "Your Gmail/Outlook is disconnected. Reconnect it to send emails." };
  }
  const note = brokenBox ? "Your mailbox is disconnected, so this goes from the company ID." : undefined;
  if (s.api) return { via: "domain", address: s.api.from, display, note };
  return { via: "blocked", address: null, display, note: "Email API is not added yet. Ask your admin to add it in Settings → Email API." };
}
