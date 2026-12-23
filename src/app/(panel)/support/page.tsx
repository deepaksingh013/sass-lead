"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, CheckCircle2Icon, LifeBuoyIcon, MessageSquareIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Card } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { RaiseTicketModal, ReplyBox, ROLE_NAME, Thread, TicketInfo, TicketRow, TkPriority, TkStatus } from "@/components/tickets";
import { CLIENT_NAV, visible } from "@/lib/nav";
import { MY_COMPANY, markTicketSeen, newForClient, replyTicket, updateTicket, useTickets, whenText, type Ticket } from "@/lib/tickets";

type Filter = "all" | "open" | "reply" | "resolved";
const FILTERS: { id: Filter; label: string; test: (t: Ticket) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "open", label: "Open", test: (t) => t.status === "Open" || t.status === "In progress" },
  { id: "reply", label: "Waiting for you", test: (t) => t.status === "Waiting for client" },
  { id: "resolved", label: "Resolved", test: (t) => t.status === "Resolved" },
];

/**
 * Help → Support Tickets. Anyone in the client's team raises a ticket (with screenshots); it goes to the
 * LeadPilot Super Admin. Admins see the whole company's tickets, others see their own.
 */
export default function SupportTickets() {
  const user = useUser();
  const router = useRouter();
  const toast = useToast();
  const all = useTickets();
  const isAdmin = user?.role === "admin";
  const [scope, setScope] = useState<"mine" | "all">("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [sel, setSel] = useState<string | null>(null);
  const [raising, setRaising] = useState(false);
  const [startPage, setStartPage] = useState<string>();

  // CRM pages this user can open, for "Where did it happen?"
  const navItems = useMemo(() => CLIENT_NAV.flatMap((s) => s.items).filter((i) => user && visible(i, user.role) && i.href !== "/support"), [user]);
  const pageName = (path: string | null) => {
    if (!path) return undefined;
    const hit = CLIENT_NAV.flatMap((s) => s.items).filter((i) => path === i.href || path.startsWith(i.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
    return hit?.label;
  };
  const pages = [...new Set([...navItems.map((i) => i.label), ...(startPage ? [startPage] : [])])];

  // "Report a problem" from the user menu opens the form, with the page the user was on
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("new")) { setStartPage(pageName(p.get("from"))); setRaising(true); router.replace("/support"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = all.filter((t) => t.client === MY_COMPANY && ((isAdmin && scope === "all") || t.by.email === user?.email))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const rows = mine.filter(FILTERS.find((f) => f.id === filter)!.test);
  const tk = mine.find((t) => t.id === sel);

  // on a big screen, open the first ticket (after the saved tickets are loaded, not the first server render)
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => { if (ready && !sel && rows[0] && window.innerWidth > 860) setSel(rows[0].id); }, [ready, sel, rows]);
  // "New reply" belongs to the person who raised the ticket
  const isMine = (t: Ticket) => t.by.email === user?.email;
  useEffect(() => { if (tk && isMine(tk) && newForClient(tk)) markTicketSeen(tk.id, "client"); }, [tk]); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (f: Filter) => mine.filter(FILTERS.find((x) => x.id === f)!.test).length;
  if (!user) return null;

  return (
    <Page title="Support Tickets" crumb="Acme Realty / Help / Support Tickets"
      actions={<button className="btn primary sm" onClick={() => { setStartPage(undefined); setRaising(true); }}><PlusIcon size={14} /> Raise a ticket</button>}>
      <div className="tk-hero">
        <span className="tk-hero-ico"><LifeBuoyIcon size={20} /></span>
        <div>
          <b>Facing a problem? Raise a ticket.</b>
          <span>It goes straight to the LeadPilot support team. Add a screenshot so we can fix it faster. Urgent tickets are seen first.</span>
        </div>
        <div className="tk-hero-n">
          <span><b>{count("open")}</b> open</span>
          <span className={count("reply") ? "warn" : ""}><b>{count("reply")}</b> waiting for you</span>
          <span><b>{count("resolved")}</b> resolved</span>
        </div>
      </div>

      <div className={`tk-layout ${tk ? "has-sel" : ""}`}>
        <Card flush className="tk-list">
          <div className="tk-list-h">
            <div className="seg">
              {FILTERS.map((f) => <button key={f.id} className={filter === f.id ? "on" : ""} onClick={() => { setFilter(f.id); setSel(null); }}>{f.label} {count(f.id)}</button>)}
            </div>
            {isAdmin && (
              <div className="seg">
                <button className={scope === "all" ? "on" : ""} onClick={() => { setScope("all"); setSel(null); }}>Whole team</button>
                <button className={scope === "mine" ? "on" : ""} onClick={() => { setScope("mine"); setSel(null); }}>Raised by me</button>
              </div>
            )}
          </div>
          <div className="tk-rows">
            {rows.map((t) => (
              <TicketRow key={t.id} t={t} on={t.id === tk?.id} unread={isMine(t) && newForClient(t)} onClick={() => setSel(t.id)}
                meta={`${t.category}${isAdmin && scope === "all" && t.by.email !== user.email ? ` · ${t.by.name}` : ""}`} side="client" />
            ))}
            {!rows.length && (
              <div className="tk-empty">
                <MessageSquareIcon size={22} />
                <b>{mine.length ? "No tickets here" : "No tickets yet"}</b>
                <span>{mine.length ? "Try another filter." : "If something is not working, raise a ticket and we'll help."}</span>
                {!mine.length && <button className="btn sm primary" onClick={() => setRaising(true)}><PlusIcon size={14} /> Raise a ticket</button>}
              </div>
            )}
          </div>
        </Card>

        <Card className="tk-detail">
          {tk ? (
            <>
              <button className="btn sm ghost tk-back" onClick={() => setSel(null)}><ArrowLeftIcon size={14} /> All tickets</button>
              <div className="tk-head">
                <div style={{ minWidth: 0 }}>
                  <div className="tk-head-id">{tk.id} · {whenText(tk.createdAt)}</div>
                  <h2 className="tk-title">{tk.subject}</h2>
                </div>
                <div className="tk-head-tags"><TkStatus s={tk.status} side="client" /><TkPriority p={tk.priority} /></div>
              </div>
              <TicketInfo tk={tk} side="client" />
              <Thread tk={tk} me="client" />
              {tk.status === "Resolved" ? (
                <div className="tk-done">
                  <CheckCircle2Icon size={16} />
                  <span>This ticket is resolved. Problem came back?</span>
                  <button className="btn sm ml-auto" onClick={() => { updateTicket(tk.id, { status: "Open" }); toast({ title: `${tk.id} reopened`, sub: "Support will look at it again" }); }}><RotateCcwIcon size={14} /> Reopen</button>
                </div>
              ) : (
                <ReplyBox placeholder={tk.status === "Waiting for client" ? "Support asked you something. Reply here…" : "Add more details or reply to support…"}
                  buttons={[{ label: "Send reply", primary: true }]}
                  left={<button type="button" className="btn sm ghost tk-solved" onClick={() => { updateTicket(tk.id, { status: "Resolved" }); toast({ title: `${tk.id} marked as solved`, sub: "Thanks! You can reopen it any time" }); }}><CheckCircle2Icon size={14} /> Mark as solved</button>}
                  onSend={(text, files) => {
                    const ok = replyTicket(tk.id, "client", user.name, text, files);
                    if (ok) toast({ title: "Reply sent to support" }); else toast({ title: "Couldn't save the screenshots", sub: "Browser storage is full in this demo. Remove a screenshot and try again." });
                    return ok;
                  }} />
              )}
            </>
          ) : (
            <div className="tk-empty big">
              <LifeBuoyIcon size={26} />
              <b>Pick a ticket to see the replies</b>
              <span>Or raise a new one. Signed in as {user.name} · {ROLE_NAME[user.role]}</span>
            </div>
          )}
        </Card>
      </div>

      <RaiseTicketModal open={raising} onClose={() => setRaising(false)} pages={pages} startPage={startPage}
        onRaised={(t) => { setRaising(false); setFilter("all"); setSel(t.id); }} />
    </Page>
  );
}
