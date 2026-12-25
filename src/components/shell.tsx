"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { DemoUser } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/auth";
import { Bell, Menu, Building2, Check, ChevronDown, ChevronRight, LayoutGrid, LifeBuoy, Lock as LockIcon, LogOut, Mail, Plus, Search, Settings } from "lucide-react";
import { useFollowUps } from "@/lib/follow-ups";
import { CLIENT_NAV, SUPER_NAV, visible, type NavItem } from "@/lib/nav";
import { MY_COMPANY, newForClient, useTickets } from "@/lib/tickets";
import { MY_CLIENT_ID, canOpen, isPanelOff, useClients } from "@/lib/clients";
import { useSetupRequests } from "@/lib/setup-requests";
import { ImpCtx, type Imp } from "./imp";
import { SupportBanner, backToSuperAdmin } from "./support-session";
import { CommandSearch } from "./command-search";
import { LeadViewProvider } from "./lead-view";

const UserCtx = createContext<DemoUser | null>(null);
export const useUser = () => useContext(UserCtx);

export function Shell({ user, imp = null, children }: { user: DemoUser; imp?: Imp | null; children: ReactNode }) {
  // phones / tablets: the sidebar slides in from the ☰ button
  const [navOpen, setNavOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setNavOpen(false), [path]);
  return (
    <ImpCtx.Provider value={imp}><UserCtx.Provider value={user}>
      <div className={`shell ${navOpen ? "nav-open" : ""}`}>
        <Sidebar user={user} imp={imp} />
        {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} />}
        <PanelGate user={user} imp={imp}><LeadViewProvider><div className="main">{imp && <SupportBanner imp={imp} />}<TopBar user={user} imp={imp} onMenu={() => setNavOpen(true)} />{children}</div></LeadViewProvider></PanelGate>
      </div>
    </UserCtx.Provider></ImpCtx.Provider>
  );
}

function isActive(path: string, href: string, all: string[]) {
  if (path === href) return true;
  if (!path.startsWith(href + "/")) return false;
  // pick the most specific match only
  return !all.some((h) => h !== href && h.length > href.length && (path === h || path.startsWith(h + "/")));
}

const NAV_KEY = "lp_nav_folded_v1";

/** Super Admin switched this client's panel off: their team sees only this (Super Admin's own "Login as" still works) */
function PanelGate({ user, imp, children }: { user: DemoUser; imp: Imp | null; children: ReactNode }) {
  const client = useClients().find((c) => c.id === MY_CLIENT_ID);
  if (user.role === "super" || imp || !isPanelOff(client)) return children;
  return (
    <div className="gate" role="alertdialog" aria-label="Panel is off">
      <div className="card gate-box">
        <span className="gate-ic"><LockIcon size={22} /></span>
        <h2>Your panel is turned off</h2>
        <p className="muted">Contact LeadPilot to turn it on again. Your leads and data are safe.</p>
        <a className="btn primary" href="mailto:support@leadpilot.app">support@leadpilot.app</a>
        <button type="button" className="link small" onClick={() => { document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`; window.location.href = "/login"; }}>Sign out</button>
      </div>
    </div>
  );
}

function Sidebar({ user, imp }: { user: DemoUser; imp: Imp | null }) {
  const path = usePathname();
  const isSuper = user.role === "super";
  // live counts: tickets that need the Super Admin, or new support replies for this user
  const tickets = useTickets();
  const requests = useSetupRequests();
  const clientList = useClients();
  const follow = Object.values(useFollowUps());
  const live: Record<string, Pick<NavItem, "count" | "tone">> = isSuper
    ? {
        "/super/tickets": { count: tickets.filter((t) => t.status === "Open").length, tone: "red" },
        "/super/requests": { count: requests.filter((r) => r.status === "New").length, tone: "blue" },
        "/super/health": { count: clientList.filter((c) => c.health < 50).length, tone: "amber" },
      }
    : { "/follow-ups": { count: follow.filter((f) => f.today).length, tone: "blue" }, "/overdue": { count: follow.filter((f) => f.overdue).length, tone: "red" },
        "/support": { count: tickets.filter((t) => t.client === MY_COMPANY && t.by.email === user.email && newForClient(t)).length, tone: "blue" } };
  // the client only sees what Super Admin turned on for them
  const myClient = clientList.find((c) => c.id === (imp?.clientId ?? MY_CLIENT_ID));
  const sections = (isSuper ? SUPER_NAV : CLIENT_NAV)
    .map((s) => ({ ...s, items: (isSuper ? s.items : s.items.filter((i) => visible(i, user.role) && canOpen(myClient, i.href))).map((i) => (live[i.href] ? { ...i, ...live[i.href] } : i)) }))
    .filter((s) => s.items.length);
  const allHrefs = sections.flatMap((s) => s.items.map((i) => i.href));
  // folded sections are remembered; the section of the open page always unfolds
  const [folded, setFolded] = useState<string[]>(() => sections.filter((s) => s.defaultOpen === false).map((s) => s.title));
  useEffect(() => { try { const v = localStorage.getItem(NAV_KEY); if (v) setFolded(JSON.parse(v)); } catch { /* ignore */ } }, []);
  const toggle = (t: string) => { const next = folded.includes(t) ? folded.filter((x) => x !== t) : [...folded, t]; setFolded(next); localStorage.setItem(NAV_KEY, JSON.stringify(next)); };
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-logo" /> LeadPilot {isSuper && <span className="tag">SUPER</span>}
      </div>
      <nav className="nav">
        {sections.map((s, si) => {
          const hasActive = s.items.some((i) => isActive(path, i.href, allHrefs));
          const open = !s.collapsible || hasActive || !folded.includes(s.title);
          const hidden = s.items.reduce((a, i) => a + (i.tone === "red" || i.tone === "amber" ? i.count ?? 0 : 0), 0);
          return (
            <div key={s.title} className={`nav-group ${si === 0 ? "first" : ""}`}>
              {s.collapsible ? (
                <button className="nav-section nav-toggle" onClick={() => !hasActive && toggle(s.title)} aria-expanded={open}>
                  <span>{s.title}</span>
                  {!open && hidden > 0 && <span className="nav-hidden">{hidden}</span>}
                  {!open && <span className="nav-n">{s.items.length}</span>}
                  <ChevronRight size={13} className="nav-chev" style={{ transform: open ? "rotate(90deg)" : undefined }} />
                </button>
              ) : <div className="nav-section">{s.title}</div>}
              {open && s.items.map((i) => (
                <Link key={i.href} href={i.href} className={`nav-item ${isActive(path, i.href, allHrefs) ? "active" : ""}`}>
                  <span className="ico"><i.icon size={16} strokeWidth={1.9} /></span>
                  <span className="nav-label">{i.label}</span>
                  {i.count != null && i.count > 0 && <span className={`count ${i.tone ?? "red"}`}>{i.count}</span>}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="side-foot">
        {isSuper ? (<><b>Platform owner</b><span className="muted">{clientList.length} clients · {clientList.filter((c) => c.status === "Active").length} active</span></>) : (<><b>{myClient?.name ?? "Acme Realty Pvt Ltd"}</b><span className="muted">{myClient ? `${myClient.plan} plan · ${myClient.users.replace(" / ", "/")} users` : "Growth plan · 42/50 users"}</span></>)}
      </div>
    </aside>
  );
}

export function Page({ title, crumb, actions, count, children }: { title: string; crumb?: string; actions?: ReactNode; count?: number; children: ReactNode }) {
  const user = useUser();
  const isSuper = user?.role === "super";
  return (
    <>
      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          <div className="crumbs">{crumb ?? (isSuper ? `Super Admin / ${title}` : `Acme Realty / ${title}`)}</div>
          <h1 className="page-title">{title}{count != null && <span className="page-count">{count.toLocaleString("en-IN")}</span>}</h1>
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
      <div className="content">{children}</div>
    </>
  );
}

const BRANCH_LIST = ["All branches", "Mumbai – Andheri", "Thane", "Pune – Baner", "Bengaluru – Whitefield", "Hyderabad"];
const NOTIFS: { title: string; sub: string; time: string; href: string; unread?: boolean }[] = [
  { title: "9 hot leads have no follow-up date", sub: "Set a date so they aren't missed", time: "5 min", href: "/overdue", unread: true },
  { title: "New Meta leads: 42", sub: "Skyline Heights – Instagram", time: "12 min", href: "/leads", unread: true },
  { title: "Ravi Kulkarni replied by email", sub: "“Does the 2BHK come with parking?”", time: "1 hr", href: "/email" },
  { title: "Rohit's phone stopped recording", sub: "Last recording 2 days ago", time: "3 hr", href: "/setup/calling" },
];

/** Fixed top bar: only global things (search, branch, language, notifications, profile). Page buttons live in each page's header. */
function TopBar({ user, imp, onMenu }: { user: DemoUser; imp: Imp | null; onMenu: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const isSuper = user.role === "super";
  const [searchOpen, setSearchOpen] = useState(false);
  const [open, setOpen] = useState<null | "branch" | "notif" | "user">(null);
  const [branch, setBranch] = useState(BRANCH_LIST[0]);
  const [lang, setLang] = useState<"EN" | "हिं">("EN");
  const [read, setRead] = useState(false);
  const unread = read ? 0 : NOTIFS.filter((n) => n.unread).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "/" && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const toggle = (k: "branch" | "notif" | "user") => setOpen(open === k ? null : k);
  const logout = () => {
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
    router.replace("/login");
    router.refresh();
  };

  return (
    <header className="topbar">
      {open && <div className="topbar-scrim" onClick={() => setOpen(null)} />}
      <button className="topbar-icon mob-menu" aria-label="Open menu" onClick={onMenu}><Menu size={18} /></button>
      <button className="search topbar-search" onClick={() => setSearchOpen(true)} aria-label="Search">
        <Search size={16} />
        <span className="topbar-search-ph">{isSuper ? "Search clients or pages…" : "Search leads, phone, pages…"}</span>
        <span className="kbd">Ctrl K</span>
      </button>
      <CommandSearch user={user} open={searchOpen} onClose={() => setSearchOpen(false)} />
      <div className="spacer" />

      {!isSuper && (
        <div className="pop-wrap">
          <button className="topbar-btn" onClick={() => toggle("branch")}><Building2 size={16} /><span>{branch}</span><ChevronDown size={14} /></button>
          {open === "branch" && (
            <div className="menu pop" style={{ minWidth: 230 }}>
              <div className="pop-title">Show data for</div>
              {BRANCH_LIST.map((b) => <button key={b} onClick={() => { setBranch(b); setOpen(null); }}>{b === branch ? <Check size={14} /> : <span style={{ width: 14 }} />} {b}</button>)}
              <div className="pop-div" />
              <Link href="/branches" className="pop-act" onClick={() => setOpen(null)}><Plus size={14} /> Add a branch</Link>
              <Link href="/branches" className="pop-act" onClick={() => setOpen(null)}><Settings size={14} /> Manage branches</Link>
            </div>
          )}
        </div>
      )}
      {!isSuper && (
        <div className="seg" role="group" aria-label="Language">
          {(["EN", "हिं"] as const).map((l) => <button key={l} className={lang === l ? "on" : ""} onClick={() => setLang(l)}>{l}</button>)}
        </div>
      )}

      <div className="pop-wrap">
        <button className="topbar-icon" aria-label="Notifications" onClick={() => toggle("notif")}>
          <Bell size={18} />{unread > 0 && <span className="dot-count">{unread}</span>}
        </button>
        {open === "notif" && (
          <div className="menu pop" style={{ width: 340, padding: 0 }}>
            <div className="row" style={{ padding: "12px 14px", borderBottom: "1px solid var(--line)" }}>
              <b className="small">Notifications</b>
              <button className="link xs ml-auto" onClick={() => setRead(true)}>Mark all read</button>
            </div>
            {NOTIFS.map((n) => (
              <button key={n.title} className="notif" onClick={() => { setOpen(null); router.push(n.href); }}>
                <span className="notif-dot" style={{ background: n.unread && !read ? "var(--primary)" : "transparent" }} />
                <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}><b className="small" style={{ display: "block" }}>{n.title}</b><span className="xs muted">{n.sub}</span></span>
                <span className="xs muted">{n.time}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pop-wrap">
        <button className="topbar-user" onClick={() => toggle("user")}>
          <span className="avatar">{user.initials}</span>
          <span className="small" style={{ textAlign: "left", lineHeight: 1.25 }}><b style={{ display: "block" }}>{user.name}</b><span className="muted xs">{user.title}</span></span>
          <ChevronDown size={14} color="var(--muted)" />
        </button>
        {open === "user" && (
          <div className="menu pop" style={{ minWidth: 230 }}>
            <div style={{ padding: "8px 10px 10px", borderBottom: "1px solid var(--line)", marginBottom: 4 }}>
              <b className="small" style={{ display: "block" }}>{user.name}</b><span className="xs muted">{user.email}</span>
            </div>
            {imp && <button onClick={() => backToSuperAdmin(imp)} style={{ color: "var(--primary)" }}><LogOut size={14} /> Back to Super Admin</button>}
            <button onClick={() => { setOpen(null); router.push("/screens"); }}><LayoutGrid size={14} /> All screens index</button>
            {!isSuper && <button onClick={() => { setOpen(null); router.push("/email"); }}><Mail size={14} /> My email settings</button>}
            {!isSuper && <button onClick={() => { setOpen(null); router.push(`/support?new=1&from=${encodeURIComponent(path)}`); }}><LifeBuoy size={14} /> Report a problem</button>}
            {isSuper && <button onClick={() => { setOpen(null); router.push("/super/tickets"); }}><LifeBuoy size={14} /> Support tickets</button>}
            <button onClick={logout} style={{ color: "var(--red)" }}><LogOut size={14} /> Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
