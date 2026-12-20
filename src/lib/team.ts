"use client";

import { useSyncExternalStore } from "react";

/** Demo-only store for the company's roles and people. Kept in localStorage so Roles, Users and Hierarchy stay in sync. */

export type Access = "own" | "team" | "all";

export interface RoleDef {
  id: string;
  name: string;
  color: string;
  reportsTo: string | null; // role id of the manager role
  access: Access; // whose leads they can see
  perms: string[];
  locked?: boolean; // Admin can't be deleted or demoted
}

export interface Member {
  id: string;
  name: string;
  email: string;
  roleId: string;
  managerId: string | null; // member id of the person they report to
  team: string;
  branch: string;
  leads: number;
  last: string;
  active: boolean;
  leave?: boolean;
}

export const PERMISSIONS: { id: string; label: string; hint: string }[] = [
  { id: "add", label: "Add & import leads", hint: "Add a lead, upload Excel, Meta sync" },
  { id: "assign", label: "Assign & transfer leads", hint: "Give leads to people below them" },
  { id: "recordings", label: "Listen to others' calls", hint: "Recordings & transcripts of their team" },
  { id: "export", label: "Export / download leads", hint: "Download to Excel" },
  { id: "users", label: "Add & manage users", hint: "Invite, deactivate, change role" },
  { id: "settings", label: "Change company settings", hint: "Statuses, roles, keys, email" },
];

export const ACCESS_LABEL: Record<Access, string> = { own: "Only their own leads", team: "Their team's leads", all: "All company leads" };
export const ROLE_COLORS = ["#4f46e5", "#7c3aed", "#0d9488", "#2563eb", "#ea580c", "#db2777", "#16a34a", "#64748b"];

const DEFAULT_ROLES: RoleDef[] = [
  { id: "admin", name: "Admin", color: "#4f46e5", reportsTo: null, access: "all", perms: PERMISSIONS.map((p) => p.id), locked: true },
  { id: "branch-head", name: "Branch Head", color: "#7c3aed", reportsTo: "admin", access: "all", perms: ["add", "assign", "recordings", "export", "users"] },
  { id: "team-leader", name: "Team Leader", color: "#0d9488", reportsTo: "branch-head", access: "team", perms: ["add", "assign", "recordings"] },
  { id: "agent", name: "Agent", color: "#2563eb", reportsTo: "team-leader", access: "own", perms: [] },
];

const DEFAULT_MEMBERS: Member[] = [
  { id: "m1", name: "Rahul Kapoor", email: "admin@acmerealty.in", roleId: "admin", managerId: null, team: "—", branch: "All", leads: 0, last: "Now", active: true },
  { id: "m9", name: "Sunita Rao", email: "sunita@acmerealty.in", roleId: "branch-head", managerId: "m1", team: "—", branch: "Thane", leads: 0, last: "1 hr ago", active: true },
  { id: "m2", name: "Amit Verma", email: "amit@acmerealty.in", roleId: "team-leader", managerId: "m9", team: "Team Amit V.", branch: "Mumbai – Andheri", leads: 0, last: "5 min ago", active: true },
  { id: "m10", name: "Neha Joshi", email: "neha@acmerealty.in", roleId: "team-leader", managerId: "m9", team: "Team Neha J.", branch: "Thane", leads: 0, last: "30 min ago", active: true },
  { id: "m3", name: "Priya Sharma", email: "priya@acmerealty.in", roleId: "agent", managerId: "m2", team: "Team Amit V.", branch: "Mumbai – Andheri", leads: 124, last: "Now", active: true },
  { id: "m4", name: "Karan Mehta", email: "karan@acmerealty.in", roleId: "agent", managerId: "m2", team: "Team Amit V.", branch: "Mumbai – Andheri", leads: 96, last: "12 min ago", active: true },
  { id: "m5", name: "Fatima Khan", email: "fatima@acmerealty.in", roleId: "agent", managerId: "m2", team: "Team Amit V.", branch: "Mumbai – Andheri", leads: 41, last: "1 hr ago", active: true },
  { id: "m6", name: "Sneha Iyer", email: "sneha@acmerealty.in", roleId: "agent", managerId: "m10", team: "Team Neha J.", branch: "Thane", leads: 88, last: "20 min ago", active: true },
  { id: "m7", name: "Arjun Das", email: "arjun@acmerealty.in", roleId: "agent", managerId: "m10", team: "Team Neha J.", branch: "Thane", leads: 176, last: "3 hr ago", active: true },
  { id: "m8", name: "Rohit Nair", email: "rohit@acmerealty.in", roleId: "agent", managerId: "m10", team: "Team Neha J.", branch: "Pune – Baner", leads: 188, last: "2 days ago", active: true, leave: true },
];

interface TeamState { roles: RoleDef[]; members: Member[] }
const DEFAULTS: TeamState = { roles: DEFAULT_ROLES, members: DEFAULT_MEMBERS };
const KEY = "lp_team_v1";
const listeners = new Set<() => void>();
let cache: TeamState | null = null;

function read(): TeamState {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULTS;
  try { cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { cache = DEFAULTS; }
  return cache!;
}

export function saveTeam(patch: Partial<TeamState>) {
  cache = { ...read(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function useTeam(): TeamState {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => DEFAULTS);
}

/** Roles in hierarchy order (top first) with their depth, for indented lists and trees. */
export function orderedRoles(roles: RoleDef[]): { role: RoleDef; depth: number }[] {
  const out: { role: RoleDef; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    roles.filter((r) => r.reportsTo === parent).forEach((r) => { out.push({ role: r, depth }); walk(r.id, depth + 1); });
  };
  walk(null, 0);
  // any role whose manager role was deleted shows at the top
  roles.filter((r) => !out.some((o) => o.role.id === r.id)).forEach((r) => out.push({ role: r, depth: 0 }));
  return out;
}

/** Roles a role may report to: anything except itself and the roles below it (no loops). */
export function possibleManagers(roles: RoleDef[], roleId: string | null): RoleDef[] {
  if (!roleId) return roles;
  const below = new Set<string>([roleId]);
  let grew = true;
  while (grew) {
    grew = false;
    roles.forEach((r) => { if (r.reportsTo && below.has(r.reportsTo) && !below.has(r.id)) { below.add(r.id); grew = true; } });
  }
  return roles.filter((r) => !below.has(r.id));
}
