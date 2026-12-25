"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CheckCheckIcon, CheckIcon, FileTextIcon, InboxIcon, Loader2Icon, PaperclipIcon, PencilIcon, PhoneIcon, SearchIcon, SendIcon, UnplugIcon, XIcon } from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Avatar, Badge, Card, Note } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { ComposeEmail, FromLine } from "@/components/email-compose";
import { ALL_LEADS, LEAD_EMAILS as EMAILS } from "@/lib/data";
import { resolveFrom, saveEmailSettings, useEmailSettings, type Provider } from "@/lib/email-settings";
import { SearchBox } from "@/components/search";

type Msg = { from: "me" | "them"; by: string; text: string; time: string; files?: string[]; sentFrom?: string };
type Thread = { id: string; leadId: string; subject: string; msgs: Msg[]; unread: boolean; status: "Sent" | "Delivered" | "Opened" | "Replied" };

const START: Thread[] = [
  { id: "t1", leadId: "ravi-kulkarni", subject: "Skyline Heights – brochure & floor plans", unread: true, status: "Replied", msgs: [
    { from: "me", by: "Priya Sharma", text: "Namaste Ravi ji,\n\nThank you for your interest in Skyline Heights. Please find the brochure and 2BHK floor plans attached.\n\nRegards,\nPriya", time: "Today, 10:48", files: ["Skyline_Brochure.pdf", "2BHK_Floor_Plan.pdf"] },
    { from: "them", by: "Ravi Kulkarni", text: "Thanks Priya. Does the 2BHK come with covered parking? Also, is Sunday possible for a visit?", time: "Today, 11:20" },
  ] },
  { id: "t2", leadId: "anita-rao", subject: "Sorry we missed you", unread: false, status: "Opened", msgs: [
    { from: "me", by: "Karan Mehta", text: "Hi Anita,\n\nI tried calling you today about your enquiry. Please let me know a good time to call back.\n\nThanks,\nKaran", time: "Today, 09:15" },
  ] },
  { id: "t3", leadId: "deepak-singh", subject: "Your site visit is confirmed", unread: false, status: "Delivered", msgs: [
    { from: "me", by: "Sneha Iyer", text: "Dear Deepak,\n\nYour site visit to Green Park is confirmed for Saturday, 11:00 AM.\n\nSee you there!\nSneha", time: "Yesterday, 18:02", files: ["Site_Location.pdf"] },
  ] },
  { id: "t4", leadId: "nikhil-bose", subject: "Thank you for visiting Skyline Heights", unread: true, status: "Replied", msgs: [
    { from: "me", by: "Karan Mehta", text: "Dear Nikhil,\n\nThank you for visiting us today. Do share any questions.\n\nWarm regards,\nKaran", time: "16 Dec, 17:40" },
    { from: "them", by: "Nikhil Bose", text: "We liked the 14th floor unit. Can you hold it till Monday?", time: "16 Dec, 21:05" },
  ] },
];

const STATUS_TONE = { Sent: "gray", Delivered: "blue", Opened: "violet", Replied: "green" } as const;

export function EmailView({ composeTo }: { composeTo: string | null }) {
  const toast = useToast();
  const user = useUser();
  const me = user?.name ?? "Priya Sharma";
  const isAgent = user?.role === "agent";

  const [threads, setThreads] = useState<Thread[]>(() => (isAgent ? START.filter((t) => t.msgs[0].by === me) : START));
  const [activeId, setActiveId] = useState<string | null>(threads[0]?.id ?? null);
  const [folder, setFolder] = useState<"All" | "Unread" | "Replied">("All");
  const [q, setQ] = useState("");
  const [reply, setReply] = useState("");
  const [replyFiles, setReplyFiles] = useState<string[]>([]);
  const replyFileRef = useRef<HTMLInputElement>(null);

  // compose
  const [open, setOpen] = useState(!!composeTo);
  const [composeLead, setComposeLead] = useState<string | null>(composeTo && EMAILS[composeTo] ? composeTo : null);
  const settings = useEmailSettings();
  const from = resolveFrom(settings, me);
  const [connecting, setConnecting] = useState<Provider | null>(null);

  const lead = (id: string) => ALL_LEADS.find((l) => l.id === id)!;
  const first = (id: string) => lead(id).name.split(" ")[0];
  const active = threads.find((t) => t.id === activeId) ?? null;

  const shown = useMemo(() => threads.filter((t) =>
    (folder === "All" || (folder === "Unread" ? t.unread : t.status === "Replied")) &&
    (lead(t.leadId).name + t.subject + EMAILS[t.leadId]).toLowerCase().includes(q.toLowerCase())), [threads, folder, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const openCompose = (leadId: string | null = null) => { setComposeLead(leadId); setOpen(true); };
  const connect = (p: Provider) => {
    setConnecting(p);
    setTimeout(() => {
      setConnecting(null);
      const email = `${me.split(" ")[0].toLowerCase()}@${settings.api?.from.split("@")[1] ?? "acmerealty.in"}`;
      saveEmailSettings({ mailboxes: { ...settings.mailboxes, [me]: { provider: p, email, status: "active" } } });
      toast({ title: `${p === "google" ? "Gmail" : "Outlook"} connected`, sub: `Your emails now go from ${email}` });
    }, 1400);
  };
  const disconnect = () => { const m = { ...settings.mailboxes }; delete m[me]; saveEmailSettings({ mailboxes: m }); toast({ title: "Mailbox disconnected", sub: "Emails will go from the company ID" }); };

  const markLater = (id: string) => {
    setTimeout(() => setThreads((ts) => ts.map((t) => (t.id === id && t.status === "Sent" ? { ...t, status: "Delivered" } : t))), 1500);
    setTimeout(() => setThreads((ts) => ts.map((t) => (t.id === id && t.status === "Delivered" ? { ...t, status: "Opened" } : t))), 6000);
  };

  const send = (e: { leadId: string; subject: string; body: string; files: string[]; from: typeof from }) => {
    const id = `t${Date.now()}`;
    const t: Thread = { id, leadId: e.leadId, subject: e.subject, unread: false, status: "Sent", msgs: [{ from: "me", by: me, text: e.body, time: "Just now", files: e.files, sentFrom: e.from.address ?? "" }] };
    setThreads([t, ...threads]); setActiveId(id); setOpen(false); markLater(id);
    toast({ title: `Email sent to ${lead(e.leadId).name}`, sub: `From ${e.from.address} · saved on the lead's timeline` });
  };

  const sendReply = () => {
    if (!active || !reply.trim() || from.via === "blocked") return;
    setThreads(threads.map((t) => (t.id === active.id ? { ...t, status: "Sent", msgs: [...t.msgs, { from: "me", by: me, text: reply, time: "Just now", sentFrom: from.address ?? "", files: replyFiles.length ? replyFiles : undefined }] } : t)));
    markLater(active.id); setReply(""); setReplyFiles([]);
    toast({ title: `Reply sent to ${lead(active.leadId).name}` });
  };
  const pickReplyFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const names = Array.from(list).map((f) => f.name);
    setReplyFiles((prev) => [...prev, ...names.filter((n) => !prev.includes(n))]);
  };

  const unread = threads.filter((t) => t.unread).length;

  return (
    <Page title="Email" crumb={`Acme Realty / Email${isAgent ? " · my emails" : " · all team emails"}`}
      actions={<button className="btn primary sm" onClick={() => openCompose(null)}><PencilIcon size={14} /> New email</button>}>
      <div className="grid g4">
        <div className="card stat"><div className="label">Sent today</div><div className="value">{86 + threads.filter((t) => t.msgs.some((m) => m.time === "Just now")).length}</div></div>
        <div className="card stat"><div className="label">Opened</div><div className="value">62%</div><div className="hint green">customers read it</div></div>
        <div className="card stat"><div className="label">Replied</div><div className="value">{threads.filter((t) => t.status === "Replied").length}</div></div>
        <div className="card stat warn"><div className="label">Unread replies</div><div className="value">{unread}</div></div>
      </div>

      <div className="card row" style={{ gap: 12, padding: 14 }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div className="xs muted b" style={{ marginBottom: 6 }}>YOU SEND FROM</div>
          <FromLine from={from} />
          {from.via !== "personal" && from.note && <div className="xs mt8" style={{ color: from.via === "blocked" ? "var(--red)" : "#b45309" }}>{from.note}</div>}
        </div>
        {settings.allowPersonal && (from.via === "personal" ? (
          <button className="btn sm" onClick={disconnect}><UnplugIcon size={14} /> Disconnect {from.provider === "google" ? "Gmail" : "Outlook"}</button>
        ) : (
          <div className="col" style={{ gap: 6 }}>
            <span className="xs muted">Send from your own mailbox instead:</span>
            <div className="row" style={{ gap: 6 }}>
              {(["google", "microsoft"] as const).map((p) => (
                <button key={p} className="btn sm" disabled={!!connecting} onClick={() => connect(p)}>
                  {connecting === p ? <Loader2Icon size={14} style={{ animation: "spin 0.8s linear infinite" }} /> : <span style={{ fontWeight: 800, color: p === "google" ? "#ea4335" : "#0078d4" }}>{p === "google" ? "G" : "O"}</span>}
                  Connect {p === "google" ? "Gmail" : "Outlook"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: "320px 1fr", alignItems: "start" }}>
        {/* list */}
        <Card flush>
          <div style={{ padding: 12, borderBottom: "1px solid var(--line)" }}>
            <SearchBox value={q} onChange={setQ} placeholder="Search name, email, subject" />
            <div className="row mt8" style={{ gap: 6 }}>
              {(["All", "Unread", "Replied"] as const).map((f) => <button key={f} className={`chip ${folder === f ? "soft-on" : ""}`} onClick={() => setFolder(f)}>{f}{f === "Unread" && unread ? ` · ${unread}` : ""}</button>)}
            </div>
          </div>
          {shown.length === 0 && <div className="small muted" style={{ padding: 20, textAlign: "center" }}>No emails here.</div>}
          {shown.map((t) => {
            const l = lead(t.leadId);
            const last = t.msgs[t.msgs.length - 1];
            return (
              <div key={t.id} className="list-row" style={{ padding: "12px 14px", cursor: "pointer", alignItems: "flex-start", background: t.id === activeId ? "#eef2ff" : undefined }}
                onClick={() => { setActiveId(t.id); setThreads(threads.map((x) => (x.id === t.id ? { ...x, unread: false } : x))); }}>
                <Avatar name={l.name} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row nowrap" style={{ gap: 6 }}><b className="small" style={{ flex: 1 }}>{l.name}</b><span className="xs muted">{last.time.replace("Today, ", "")}</span></div>
                  <div className="xs" style={{ fontWeight: t.unread ? 700 : 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.subject}</div>
                  <div className="row nowrap" style={{ gap: 6, marginTop: 4 }}>
                    <Badge tone={STATUS_TONE[t.status]}>{t.status}</Badge>
                    {t.unread && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--primary)" }} />}
                  </div>
                </div>
              </div>
            );
          })}
        </Card>

        {/* thread */}
        {active ? (
          <div className="card" style={{ padding: 0 }}>
            <div className="row" style={{ padding: "14px 18px", borderBottom: "1px solid var(--line)" }}>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 16 }}>{active.subject}</b>
                <div className="xs muted">{lead(active.leadId).name} · {EMAILS[active.leadId]} · {lead(active.leadId).campaign}</div>
              </div>
              <Link href={`/leads/${active.leadId}`} className="btn sm">Open lead</Link>
            </div>
            <div className="col" style={{ padding: 18, gap: 12 }}>
              {active.msgs.map((m, i) => (
                <div key={i} className="card" style={{ padding: 14, background: m.from === "me" ? "#f8fafc" : "#fff", borderColor: m.from === "them" ? "#c7d2fe" : undefined }}>
                  <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                    <Avatar name={m.by} size="sm" />
                    <div style={{ flex: 1 }}><b className="small">{m.by}</b> <span className="xs muted">{m.from === "me" ? `<${m.sentFrom || `${settings.api?.from ?? "sales@acmerealty.in"}`}>` : `<${EMAILS[active.leadId]}>`}</span></div>
                    <span className="xs muted">{m.time}</span>
                  </div>
                  <div className="small" style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{m.text}</div>
                  {m.files && m.files.length > 0 && (
                    <div className="row mt8" style={{ gap: 6 }}>{m.files.map((f) => <span key={f} className="chip" style={{ cursor: "default" }}><FileTextIcon size={13} /> {f}</span>)}</div>
                  )}
                  {m.from === "me" && i === active.msgs.length - 1 && (
                    <div className="xs muted row mt8" style={{ gap: 4 }}>
                      {active.status === "Sent" ? <><CheckIcon size={13} /> Sent</> : active.status === "Delivered" ? <><CheckCheckIcon size={13} /> Delivered</> : <><CheckCheckIcon size={13} color="var(--primary)" /> Opened by customer</>}
                    </div>
                  )}
                </div>
              ))}
              <div className="card" style={{ padding: 12 }}>
                <textarea className="input" rows={3} placeholder={`Reply to ${first(active.leadId)}…`} value={reply} onChange={(e) => setReply(e.target.value)} style={{ border: 0, resize: "vertical" }} />
                {replyFiles.length > 0 && (
                  <div className="row mt8" style={{ gap: 6, flexWrap: "wrap" }}>{replyFiles.map((f) => <span key={f} className="chip on" style={{ cursor: "default" }}><FileTextIcon size={13} /> {f} <button className="link" style={{ display: "inline-flex" }} onClick={() => setReplyFiles(replyFiles.filter((x) => x !== f))}><XIcon size={12} /></button></span>)}</div>
                )}
                <div className="row">
                  <input ref={replyFileRef} type="file" multiple hidden onChange={(e) => { pickReplyFiles(e.target.files); e.target.value = ""; }} />
                  <button className="btn sm ghost" onClick={() => replyFileRef.current?.click()}><PaperclipIcon size={14} /> Attach</button>
                  <span className="xs muted ml-auto">from {from.address ?? "—"}</span><button className="btn primary sm" disabled={!reply.trim() || from.via === "blocked"} onClick={sendReply}><SendIcon size={14} /> Send reply</button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="card col" style={{ alignItems: "center", padding: 50, gap: 10 }}>
            <InboxIcon size={36} color="var(--muted)" />
            <b>No email selected</b>
            <button className="btn primary" onClick={() => openCompose(null)}><PencilIcon size={14} /> Write an email</button>
          </div>
        )}
      </div>

      <Note tone="blue">Every email and reply is saved on the lead&apos;s timeline, and moves with the lead if it is transferred.</Note>

      <ComposeEmail open={open} onClose={() => setOpen(false)} leadId={composeLead} onSent={send} />
    </Page>
  );
}
