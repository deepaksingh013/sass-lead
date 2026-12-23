"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftIcon, CheckCircle2Icon, FileSpreadsheetIcon, InboxIcon, LifeBuoyIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card, Stat } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { SearchBox, matches } from "@/components/search";
import { ReplyBox, Thread, TicketInfo, TicketRow, TkPriority, TkStatus } from "@/components/tickets";
import {
  PRIORITIES, SUPPORT_NAME, TICKET_STATUSES, markTicketSeen, newForSupport, replyTicket, updateTicket, useTickets, whenText,
  type TicketPriority, type TicketStatus,
} from "@/lib/tickets";
import { downloadXlsx } from "@/lib/xlsx";

const PRI_RANK: Record<TicketPriority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
const STATUS_RANK: Record<TicketStatus, number> = { Open: 0, "In progress": 1, "Waiting for client": 2, Resolved: 3 };
const QUICK = ["We are checking this now.", "Can you share a screenshot of the screen?", "Can you share the lead's phone number?", "Fixed. Please check and tell us."];

/**
 * Super Admin → Support Tickets: every ticket raised by any client lands here (assigned to the Super Admin for now).
 * Needs-reply tickets come first, then by urgency.
 */
export default function SuperTickets() {
  const toast = useToast();
  const all = useTickets();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | TicketStatus>("all");
  const [pri, setPri] = useState("any");
  const [client, setClient] = useState("any");
  const [sel, setSel] = useState<string | null>(null);

  const clients = useMemo(() => [...new Set(all.map((t) => t.client))].sort(), [all]);
  const rows = useMemo(() => all
    .filter((t) => (status === "all" || t.status === status) && (pri === "any" || t.priority === pri) && (client === "any" || t.client === client)
      && matches(q, t.id, t.subject, t.client, t.by.name, t.by.email, t.category, t.lead))
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || PRI_RANK[a.priority] - PRI_RANK[b.priority] || b.updatedAt.localeCompare(a.updatedAt)),
  [all, q, status, pri, client]);
  const tk = all.find((t) => t.id === sel);

  // open the first ticket on a big screen, once the saved tickets are loaded
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => { if (ready && !sel && rows[0] && window.innerWidth > 860) setSel(rows[0].id); }, [ready, sel, rows]);
  useEffect(() => { if (tk && newForSupport(tk)) markTicketSeen(tk.id, "support"); }, [tk]);

  const n = (s: TicketStatus) => all.filter((t) => t.status === s).length;
  const hot = all.filter((t) => t.status !== "Resolved" && (t.priority === "Urgent" || t.priority === "High")).length;
  const week = all.filter((t) => t.status === "Resolved" && Date.now() - new Date(t.resolvedAt ?? t.updatedAt).getTime() < 7 * 864e5).length;

  const exportExcel = () => {
    downloadXlsx(`support-tickets-${new Date().toISOString().slice(0, 10)}`, "Support tickets",
      ["Ticket", "Client", "Raised by", "Role", "Email", "Subject", "Type", "Where", "Lead", "Priority", "Status", "Raised on", "Last update", "Messages", "Screenshots", "Assigned to"],
      rows.map((t) => [t.id, t.client, t.by.name, t.by.role, t.by.email, t.subject, t.category, t.page, t.lead ?? "", t.priority, t.status,
        whenText(t.createdAt), whenText(t.updatedAt), t.msgs.length, t.msgs.reduce((a, m) => a + (m.files?.length ?? 0), 0), t.assignee]));
    toast({ title: "Excel downloaded", sub: `${rows.length} ticket${rows.length === 1 ? "" : "s"} exported` });
  };
  const pick = (id: string) => setSel(id);

  return (
    <Page title="Support Tickets" count={all.length} crumb="LeadPilot / Super Admin / Support Tickets"
      actions={<button className="btn sm primary" onClick={exportExcel} disabled={!rows.length}><FileSpreadsheetIcon size={14} /> Export Excel</button>}>
      <div className="grid g5">
        <Stat label="Need your reply" value={n("Open")} hint={n("Open") ? "new or client replied" : "all answered"} hintTone={n("Open") ? "red" : "green"} variant={n("Open") ? "warn" : undefined} />
        <Stat label="Urgent or high" value={hot} hint="not resolved yet" hintTone={hot ? "amber" : "muted"} />
        <Stat label="In progress" value={n("In progress")} hint="you are working on it" />
        <Stat label="Waiting for client" value={n("Waiting for client")} hint="you asked them something" />
        <Stat label="Resolved" value={week} hint="in the last 7 days" hintTone="green" />
      </div>

      <Card flush>
        <div className="row tk-bar">
          <SearchBox value={q} onChange={setQ} placeholder="Search ticket, client, person, lead" width={260} />
          <div className="seg">
            <button className={status === "all" ? "on" : ""} onClick={() => { setStatus("all"); setSel(null); }}>All {all.length}</button>
            {TICKET_STATUSES.map((s) => <button key={s} className={status === s ? "on" : ""} onClick={() => { setStatus(s); setSel(null); }}>{s} {n(s)}</button>)}
          </div>
          <div style={{ width: 140 }}><Select value={pri} ariaLabel="Priority" onChange={(v) => { setPri(v); setSel(null); }} options={[{ value: "any", label: "Any priority" }, ...PRIORITIES.map((p) => p.value)]} /></div>
          <div style={{ width: 180 }}><Select value={client} ariaLabel="Client" onChange={(v) => { setClient(v); setSel(null); }} options={[{ value: "any", label: "All clients" }, ...clients]} /></div>
        </div>
      </Card>

      <div className={`tk-layout ${tk ? "has-sel" : ""}`}>
        <Card flush className="tk-list">
          <div className="tk-rows">
            {rows.map((t) => <TicketRow key={t.id} t={t} on={t.id === tk?.id} unread={newForSupport(t)} onClick={() => pick(t.id)} meta={`${t.client} · ${t.by.name}`} side="support" />)}
            {!rows.length && <div className="tk-empty"><InboxIcon size={22} /><b>No tickets here</b><span>Try another filter.</span></div>}
          </div>
        </Card>

        <Card className="tk-detail">
          {tk ? (
            <>
              <button className="btn sm ghost tk-back" onClick={() => setSel(null)}><ArrowLeftIcon size={14} /> All tickets</button>
              <div className="tk-head">
                <div style={{ minWidth: 0 }}>
                  <div className="tk-head-id">{tk.id} · {tk.client}</div>
                  <h2 className="tk-title">{tk.subject}</h2>
                </div>
                <div className="tk-head-tags"><TkStatus s={tk.status} side="support" /><TkPriority p={tk.priority} /></div>
              </div>
              <div className="tk-controls">
                <label>Status <Select value={tk.status} ariaLabel="Status" options={TICKET_STATUSES}
                  onChange={(v) => { updateTicket(tk.id, { status: v as TicketStatus }); toast({ title: `${tk.id}: ${v}` }); }} /></label>
                <label>Priority <Select value={tk.priority} ariaLabel="Priority" options={PRIORITIES.map((p) => p.value)}
                  onChange={(v) => { updateTicket(tk.id, { priority: v as TicketPriority }); toast({ title: `${tk.id} priority: ${v}` }); }} /></label>
              </div>
              <TicketInfo tk={tk} side="support" />
              <Thread tk={tk} me="support" />
              {tk.status === "Resolved" ? (
                <div className="tk-done">
                  <CheckCircle2Icon size={16} />
                  <span>Resolved. The client can reopen it if the problem comes back.</span>
                  <button className="btn sm ml-auto" onClick={() => updateTicket(tk.id, { status: "In progress" })}>Reopen</button>
                </div>
              ) : (
                <ReplyBox placeholder={`Reply to ${tk.by.name} as ${SUPPORT_NAME}…`} quick={QUICK}
                  buttons={[{ label: "Send & resolve", resolve: true, icon: <CheckCircle2Icon size={14} /> }, { label: "Send reply", primary: true }]}
                  onSend={(text, files, resolve) => {
                    const ok = replyTicket(tk.id, "support", SUPPORT_NAME, text, files, resolve);
                    if (ok) toast({ title: resolve ? `${tk.id} replied and resolved` : `Reply sent to ${tk.by.name}`, sub: `${tk.client} sees it in Support Tickets` });
                    else toast({ title: "Couldn't save the screenshots", sub: "Browser storage is full in this demo. Remove a screenshot and try again." });
                    return ok;
                  }} />
              )}
            </>
          ) : (
            <div className="tk-empty big"><LifeBuoyIcon size={26} /><b>Pick a ticket</b><span>Tickets that need your reply are at the top.</span></div>
          )}
        </Card>
      </div>
    </Page>
  );
}
