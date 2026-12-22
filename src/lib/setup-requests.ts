"use client";

import { useSyncExternalStore } from "react";

/**
 * "Request a setup" forms sent from the website (/landing), seen by the Super Admin.
 * Demo only: kept in this browser's localStorage. The real app saves them in the database.
 */
export const REQUEST_STATUSES = ["New", "Contacted", "Demo given", "Won", "Not interested"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface SetupRequest {
  id: string;
  /** ISO date-time it was sent */
  at: string;
  name: string;
  company: string;
  phone: string;
  size: string;
  source: string;
  /** website page the form was sent from */
  page: string;
  status: RequestStatus;
  note: string;
}

const d = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).toISOString();
const SEED: SetupRequest[] = [
  { id: "r10", at: d(20, 13, 42), name: "Sanjay Bhatia", company: "Bhatia Builders", phone: "+91 98201 44110", size: "11–50", source: "Meta ads", page: "Pricing", status: "New", note: "" },
  { id: "r9", at: d(20, 11, 5), name: "Meera Iyer", company: "BrightPath Academy", phone: "+91 99001 22871", size: "51–150", source: "Both", page: "Contact", status: "New", note: "" },
  { id: "r8", at: d(19, 17, 30), name: "Arvind Shah", company: "Shah Home Loans", phone: "+91 97140 55602", size: "11–50", source: "Excel / other", page: "Home", status: "Contacted", note: "Wants demo on Monday" },
  { id: "r7", at: d(19, 10, 12), name: "Dr. Kavita Rao", company: "Smile Dental Clinics", phone: "+91 90080 31145", size: "1–10", source: "Meta ads", page: "Home", status: "Demo given", note: "Liked follow-ups. Sending quote" },
  { id: "r6", at: d(18, 16, 48), name: "Rohit Malhotra", company: "Skyline Motors", phone: "+91 98110 66230", size: "51–150", source: "Meta ads", page: "Pricing", status: "Won", note: "Business plan · 120 users" },
  { id: "r5", at: d(17, 12, 20), name: "Neha Kulkarni", company: "Urban Nest Realty", phone: "+91 98670 12094", size: "11–50", source: "Meta ads", page: "Features", status: "Demo given", note: "" },
  { id: "r4", at: d(16, 15, 2), name: "Imran Qureshi", company: "Qureshi Travels", phone: "+91 99209 77815", size: "1–10", source: "Excel / other", page: "Contact", status: "Not interested", note: "Budget too low" },
  { id: "r3", at: d(15, 9, 55), name: "Pallavi Joshi", company: "GreenLeaf Solar", phone: "+91 97300 40188", size: "11–50", source: "Both", page: "Home", status: "Won", note: "Growth plan" },
  { id: "r2", at: d(12, 18, 10), name: "Vikram Sethi", company: "Sethi Insurance Advisors", phone: "+91 98990 25516", size: "150+", source: "Meta ads", page: "Pricing", status: "Contacted", note: "Call back after 5 Jan" },
  { id: "r1", at: d(10, 11, 40), name: "Ananya Ghosh", company: "EduSpark Online", phone: "+91 90510 63327", size: "51–150", source: "Meta ads", page: "Home", status: "New", note: "" },
];

const KEY = "lp_setup_requests_v1";
const listeners = new Set<() => void>();
let cache: SetupRequest[] | null = null;

function read(): SetupRequest[] {
  if (cache) return cache;
  if (typeof window === "undefined") return SEED;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? SEED; } catch { cache = SEED; }
  return cache!;
}
function save(list: SetupRequest[]) {
  cache = list;
  localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((l) => l());
}

/** Called by the website form. Newest first. */
export function addSetupRequest(r: Omit<SetupRequest, "id" | "at" | "status" | "note">) {
  save([{ ...r, id: `r${Date.now().toString(36)}`, at: new Date().toISOString(), status: "New", note: "" }, ...read()]);
}
export function updateSetupRequest(id: string, patch: Partial<Pick<SetupRequest, "status" | "note">>) {
  save(read().map((r) => (r.id === id ? { ...r, ...patch } : r)));
}

export function useSetupRequests(): SetupRequest[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => SEED);
}
