import { AGENTS, ALL_LEAD_COUNTS, BRANCHES, STATUSES } from "./data";
import type { Client } from "./clients";

/* ---------------------------------------------------------------------------
 * Numbers for one client (demo). Acme uses the panel's own demo data; every
 * other client gets steady made-up numbers worked out from its lead total,
 * so the same client always shows the same numbers.
 * ------------------------------------------------------------------------- */

export interface StatusCount { id: string; name: string; color: string; count: number }
export interface BranchRow { name: string; head: string; tls: number; callers: number; leads: number; calls: number; converted: number; overdue: number }
export interface CallerRow { name: string; branch: string; tl: string; assigned: number; calls: number; interested: number; converted: number; pending: number; overdue: number; active: string }
export interface ClientStats {
  leads: number;
  importedMonth: number;
  importedToday: number;
  sources: [string, number][];
  statuses: StatusCount[];
  branches: BranchRow[];
  callers: CallerRow[];
  admins: number;
  tls: number;
  callsMonth: number;
  converted: number;
  followToday: number;
  overdue: number;
}

export const num = (s: string) => Number(String(s).replace(/[^\d]/g, "")) || 0;

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const FIRST = ["Aarti", "Rohan", "Sana", "Vikas", "Neha", "Kunal", "Pooja", "Imran", "Divya", "Manish", "Ritu", "Sahil", "Anjali", "Deepak", "Kavya", "Nitin", "Meera", "Yash", "Ayesha", "Harsh", "Tanvi", "Gaurav", "Simran", "Akash", "Bhavna", "Varun", "Payal", "Tarun", "Shreya", "Ajay"];
const LAST = ["Sharma", "Patil", "Khan", "Iyer", "Reddy", "Joshi", "Nair", "Gupta", "Desai", "Singh", "Mehta", "Rao", "Kulkarni", "Das", "Verma", "Pillai", "Shah", "Bose"];
const CITIES = ["Mumbai", "Pune", "Thane", "Bengaluru", "Hyderabad", "Delhi NCR", "Ahmedabad", "Chennai", "Jaipur", "Indore", "Nagpur", "Kolkata", "Lucknow", "Surat", "Kochi", "Noida", "Gurugram", "Nashik", "Vadodara", "Coimbatore"];
const ACTIVE = ["Just now", "2 min ago", "10 min ago", "25 min ago", "1 hr ago", "3 hr ago", "Yesterday", "2 days ago"];
const REAL_ESTATE_ONLY = ["sitevisit", "visitdone", "booked"];

const cache = new Map<string, ClientStats>();

export function clientStats(c: Client): ClientStats {
  const key = `${c.id}|${c.leads}|${c.users}|${c.limits.branches}|${c.industry}`;
  const hit = cache.get(key); if (hit) return hit;
  const r = rng(c.id);
  const leads = num(c.leads);
  const used = num(c.users.split("/")[0]);
  const acme = c.id === "acme-realty-pvt-ltd";
  const realEstate = c.industry === "Real estate";

  // ── statuses ──
  const shown = STATUSES.filter((s) => s.active && (realEstate || !REAL_ESTATE_ONLY.includes(s.id)));
  let statuses: StatusCount[];
  if (acme) statuses = shown.map((s) => ({ id: s.id, name: s.name, color: s.color, count: ALL_LEAD_COUNTS[s.id] ?? 0 }));
  else {
    const w = shown.map((s) => (ALL_LEAD_COUNTS[s.id] ?? 100) * (0.6 + r() * 0.8));
    const sum = w.reduce((a, b) => a + b, 0);
    statuses = shown.map((s, i) => ({ id: s.id, name: s.name, color: s.color, count: Math.round((w[i] / sum) * leads) }));
  }
  // the counts add up to the lead total (the rest are leads with no status yet)
  const counted = statuses.reduce((a, s) => a + s.count, 0);
  const nw = statuses.find((s) => s.id === "new");
  if (acme) { if (leads > counted) statuses.push({ id: "other", name: "Other / old statuses", color: "#cbd5e1", count: leads - counted }); }
  else if (nw) nw.count = Math.max(0, nw.count + leads - counted); // rounding only

  // ── team ──
  const admins = used ? 1 + (used > 60 ? 1 : 0) : 0;
  const tlsTotal = used ? Math.max(used > 3 ? 1 : 0, Math.round(used / 8)) : 0;
  const callerCount = Math.max(0, used - admins - tlsTotal);

  // ── branches ──
  const bCount = !used ? 0 : acme ? BRANCHES.length : Math.max(1, Math.min(c.limits.branches, c.plan === "Enterprise" ? 4 + Math.floor(r() * 5) : c.plan === "Starter" ? 1 : 1 + Math.floor(r() * 3)));
  const city0 = c.city || CITIES[Math.floor(r() * CITIES.length)];
  const names = acme ? BRANCHES.map((b) => b.name) : [city0, ...CITIES.filter((x) => x !== city0).sort(() => r() - 0.5)].slice(0, bCount).map((x, i) => (i === 0 && bCount > 1 ? `${x} (Head office)` : x));
  const share = names.map(() => 0.5 + r());
  const shareSum = share.reduce((a, b) => a + b, 0) || 1;

  // ── callers ──
  const callsMonth = num(c.calls);
  const won = statuses.filter((s) => s.id === "booked").reduce((a, s) => a + s.count, 0) || Math.round(leads * (0.008 + r() * 0.012));
  const interested = statuses.find((s) => s.id === "interested")?.count ?? 0;
  const pendingAll = (statuses.find((s) => s.id === "pending")?.count ?? 0) + (statuses.find((s) => s.id === "callback")?.count ?? 0);
  const callers: CallerRow[] = [];
  const cw = Array.from({ length: callerCount }, () => 0.4 + r());
  const cwSum = cw.reduce((a, b) => a + b, 0) || 1;
  const usedNames = new Set<string>();
  const tlNames = Array.from({ length: Math.max(1, tlsTotal) }, () => `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)][0]}.`);
  for (let i = 0; i < callerCount; i++) {
    let name = acme && AGENTS[i] ? AGENTS[i].name : "";
    while (!name || usedNames.has(name)) name = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    usedNames.add(name);
    const f = cw[i] / cwSum;
    // spread callers over branches by their share
    let pick = r() * shareSum, b = 0; while (b < names.length - 1 && pick > share[b]) { pick -= share[b]; b++; }
    const a = acme ? AGENTS[i] : undefined;
    callers.push({
      name, branch: names[b] ?? "—", tl: a ? a.team : tlNames[i % tlNames.length],
      assigned: a?.assigned ?? Math.round(leads * f),
      calls: a?.calls ?? Math.round(callsMonth * f),
      interested: Math.round(interested * f),
      converted: a?.converted ?? Math.round(won * f),
      pending: a?.pending ?? Math.round(pendingAll * f),
      overdue: a?.overdue ?? Math.floor(r() * 12),
      active: ACTIVE[Math.floor(r() * ACTIVE.length)],
    });
  }

  const branches: BranchRow[] = names.map((n, i) => {
    const mine = callers.filter((x) => x.branch === n);
    const bd = acme ? BRANCHES[i] : undefined;
    return {
      name: n, head: bd?.head ?? `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`,
      tls: Math.max(mine.length ? 1 : 0, Math.round(tlsTotal * (share[i] / shareSum))),
      callers: mine.length,
      leads: Math.round(leads * (share[i] / shareSum)),
      calls: mine.reduce((a, x) => a + x.calls, 0),
      converted: mine.reduce((a, x) => a + x.converted, 0),
      overdue: mine.reduce((a, x) => a + x.overdue, 0),
    };
  });

  const meta = c.access.includes("meta") ? 0.55 + r() * 0.2 : 0;
  const excel = (1 - meta) * (0.55 + r() * 0.2);
  const hand = (1 - meta - excel) * 0.7;
  const sources: [string, number][] = [
    ["Meta Lead Ads", Math.round(leads * meta)],
    ["Excel / CSV import", Math.round(leads * excel)],
    ["Added by hand", Math.round(leads * hand)],
  ];
  sources.push(["Website / API", Math.max(0, leads - sources.reduce((a, s) => a + s[1], 0))]);

  const out: ClientStats = {
    leads, sources: sources.filter((s) => s[1] > 0 || s[0] !== "Meta Lead Ads"),
    importedMonth: Math.round(leads * (0.06 + r() * 0.08)),
    importedToday: Math.round(leads * (0.002 + r() * 0.004)),
    statuses, branches, callers: callers.sort((a, b) => b.calls - a.calls),
    admins, tls: tlsTotal, callsMonth, converted: callers.reduce((a, x) => a + x.converted, 0) || won,
    followToday: Math.round(pendingAll * 0.08), overdue: callers.reduce((a, x) => a + x.overdue, 0),
  };
  cache.set(key, out);
  return out;
}

/** everything added up over a list of clients */
export function totalStats(list: Client[]) {
  const all = list.map((c) => ({ c, s: clientStats(c) }));
  const byStatus = new Map<string, StatusCount>();
  for (const { s } of all) for (const st of s.statuses) {
    const cur = byStatus.get(st.id); if (cur) cur.count += st.count; else byStatus.set(st.id, { ...st });
  }
  const sources = new Map<string, number>();
  for (const { s } of all) for (const [k, v] of s.sources) sources.set(k, (sources.get(k) ?? 0) + v);
  const sum = (f: (s: ClientStats) => number) => all.reduce((a, x) => a + f(x.s), 0);
  return {
    rows: all,
    clients: list.length,
    active: list.filter((c) => c.status === "Active").length,
    trial: list.filter((c) => c.status.startsWith("Trial")).length,
    leads: sum((s) => s.leads),
    importedMonth: sum((s) => s.importedMonth),
    importedToday: sum((s) => s.importedToday),
    callers: sum((s) => s.callers.length),
    tls: sum((s) => s.tls),
    admins: sum((s) => s.admins),
    branches: sum((s) => s.branches.length),
    callsMonth: sum((s) => s.callsMonth),
    converted: sum((s) => s.converted),
    overdue: sum((s) => s.overdue),
    statuses: [...byStatus.values()],
    sources: [...sources.entries()] as [string, number][],
  };
}
