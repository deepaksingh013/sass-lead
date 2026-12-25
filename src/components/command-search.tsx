"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightIcon, CornerDownLeftIcon, MegaphoneIcon, SearchIcon, UserIcon, UsersIcon } from "lucide-react";
import { ALL_LEADS, CAMPAIGNS, campaignLeadsHref, CLIENTS, LEAD_EMAILS, SAMPLE_LEADS, statusById, type Lead } from "@/lib/data";
import { useLeadView } from "./lead-view";
import { CLIENT_NAV, SUPER_NAV, visible } from "@/lib/nav";
import type { DemoUser } from "@/lib/auth";
import { matches } from "./search";

type Item = { id: string; group: string; title: string; sub?: string; href: string; icon: React.ReactNode; badge?: { text: string; color: string }; lead?: Lead };

const PEOPLE = ["Rahul Kapoor", "Sunita Rao", "Amit Verma", "Neha Joshi", "Priya Sharma", "Karan Mehta", "Fatima Khan", "Sneha Iyer", "Arjun Das", "Rohit Nair"];

/** Ctrl+K search window: leads, pages, campaigns and people in one place, keyboard friendly. */
export function CommandSearch({ user, open, onClose }: { user: DemoUser; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const isSuper = user.role === "super";
  const isAgent = user.role === "agent";
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);

  const items = useMemo<Item[]>(() => {
    const pages = (isSuper ? SUPER_NAV : CLIENT_NAV).flatMap((s) => s.items.filter((it) => isSuper || visible(it, user.role)).map((it) => ({ it, section: s.title })));
    const pageItems: Item[] = pages.filter(({ it, section }) => matches(q, it.label, section)).map(({ it, section }) => ({
      id: `p-${it.href}`, group: "Pages", title: it.label, sub: section, href: it.href, icon: <it.icon size={16} />,
    }));
    if (isSuper) {
      const clients: Item[] = CLIENTS.filter((c) => q && matches(q, c.name, c.plan)).map((c) => ({ id: `c-${c.name}`, group: "Clients", title: c.name, sub: `${c.plan} · ${c.users} users`, href: "/super/clients", icon: <UsersIcon size={16} /> }));
      return [...clients.slice(0, 6), ...pageItems.slice(0, q ? 6 : 8)];
    }
    const leads: Item[] = [...ALL_LEADS, ...SAMPLE_LEADS].filter((l) => (!isAgent || l.owner === user.name) && q && matches(q, l.name, l.mobile, LEAD_EMAILS[l.id], l.campaign)).map((l) => {
      const st = statusById(l.status);
      return { id: `l-${l.id}`, group: "Leads", title: l.name, sub: `+91 ${l.mobile} · ${l.campaign}`, href: `/leads/${l.id}`, icon: <UserIcon size={16} />, badge: { text: st.name, color: st.color }, lead: l };
    });
    const camps: Item[] = isAgent ? [] : CAMPAIGNS.filter((c) => q && matches(q, c.name)).map((c) => ({ id: `cm-${c.id}`, group: "Campaigns", title: c.name, sub: `${c.total.toLocaleString("en-IN")} leads`, href: campaignLeadsHref(c.name), icon: <MegaphoneIcon size={16} /> }));
    const people: Item[] = isAgent ? [] : PEOPLE.filter((p) => q && matches(q, p)).map((p) => ({ id: `u-${p}`, group: "People", title: p, sub: "Team member", href: "/users", icon: <UsersIcon size={16} /> }));
    return [...leads.slice(0, 6), ...camps.slice(0, 3), ...people.slice(0, 3), ...pageItems.slice(0, q ? 5 : 8)];
  }, [q, isSuper, isAgent, user.name, user.role]);

  useEffect(() => { setI(0); }, [q]);
  useEffect(() => { listRef.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);

  const { view } = useLeadView();
  const go = (it?: Item) => { if (!it) return; onClose(); if (it.lead) view(it.lead); else router.push(it.href); };
  if (!open) return null;

  let last = "";
  return createPortal(
    <div className="cmd-overlay" onMouseDown={onClose}>
      <div className="cmd" role="dialog" aria-label="Search" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmd-input">
          <SearchIcon size={18} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={isSuper ? "Search clients or pages…" : "Search leads by name, phone or email, or jump to a page…"}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(items.length - 1, x + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
              else if (e.key === "Enter") { e.preventDefault(); go(items[i]); }
              else if (e.key === "Escape") onClose();
            }} />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmd-list" ref={listRef}>
          {!q && <div className="cmd-hint">Type a name, mobile number or email to find a lead. Or pick a page:</div>}
          {items.length === 0 && (
            <div className="cmd-empty"><b>No results for “{q}”</b><div className="small muted">Try a phone number, part of a name, or a page like “Email”.</div></div>
          )}
          {items.map((it, idx) => {
            const head = it.group !== last ? it.group : null; last = it.group;
            return (
              <div key={it.id}>
                {head && <div className="cmd-group">{head}</div>}
                <button data-i={idx} className={`cmd-item ${idx === i ? "on" : ""}`} onMouseEnter={() => setI(idx)} onClick={() => go(it)}>
                  <span className="cmd-ico">{it.icon}</span>
                  <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                    <b className="small" style={{ display: "block" }}>{it.title}</b>
                    {it.sub && <span className="xs muted" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</span>}
                  </span>
                  {it.badge && <span className="badge" style={{ background: `${it.badge.color}15`, color: it.badge.color }}>{it.badge.text}</span>}
                  {idx === i ? <CornerDownLeftIcon size={14} color="var(--muted)" /> : <ArrowRightIcon size={14} color="#cbd5e1" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="cmd-foot"><span><span className="kbd">↑</span><span className="kbd">↓</span> move</span><span><span className="kbd">Enter</span> open</span><span><span className="kbd">Esc</span> close</span></div>
      </div>
    </div>,
    document.body,
  );
}
