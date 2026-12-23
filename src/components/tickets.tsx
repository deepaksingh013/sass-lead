"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2Icon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, FlameIcon, ImageIcon, ImagePlusIcon, InfoIcon, LifeBuoyIcon, MessageSquareIcon, SendIcon, XIcon,
} from "lucide-react";
import { Badge, Card } from "./ui";
import { Modal, useToast } from "./interactive";
import { Select } from "./select";
import { useUser } from "./shell";
import { initials, type Tone } from "@/lib/data";
import {
  CATEGORIES, MY_COMPANY, PRIORITIES, SUPPORT_NAME, deviceText, imageToFile, kb, raiseTicket, useTickets, whenText,
  type Ticket, type TicketFile, type TicketPriority, type TicketStatus,
} from "@/lib/tickets";

export const ROLE_NAME: Record<string, string> = { admin: "Admin", tl: "Team Leader", agent: "Telecaller", super: "Super Admin" };

/* ---------- badges ---------- */
const STATUS_TONE: Record<TicketStatus, Tone> = { Open: "blue", "In progress": "violet", "Waiting for client": "amber", Resolved: "green" };
const PRI_TONE: Record<TicketPriority, Tone> = { Low: "gray", Medium: "blue", High: "orange", Urgent: "red" };
export const statusText = (s: TicketStatus, side: "client" | "support") => (side === "client" && s === "Waiting for client" ? "Waiting for your reply" : s);
export const TkStatus = ({ s, side }: { s: TicketStatus; side: "client" | "support" }) => <Badge tone={STATUS_TONE[s]}>{statusText(s, side)}</Badge>;
export const TkPriority = ({ p }: { p: TicketPriority }) => <Badge tone={PRI_TONE[p]}>{p === "Urgent" && <FlameIcon size={11} />}{p}</Badge>;

/* ---------- screenshots: pick, paste, drop ---------- */
export function useAttach(max = 4) {
  const [files, setFiles] = useState<TicketFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<TicketFile[]>([]);
  const set = (f: TicketFile[]) => { ref.current = f; setFiles(f); };
  const add = async (list: File[]) => {
    setError("");
    const imgs = list.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) { if (list.length) setError("Only images can be added (screenshots, PNG, JPG)."); return; }
    const room = max - ref.current.length;
    if (room <= 0) { setError(`You can add up to ${max} images.`); return; }
    const ok = imgs.filter((f) => f.size <= 15e6);
    setBusy(true);
    try {
      const out: TicketFile[] = [];
      for (const f of ok.slice(0, room)) out.push(await imageToFile(f));
      set([...ref.current, ...out]);
      if (ok.length > room) setError(`Only ${max} images per message, the rest were left out.`);
      else if (ok.length < imgs.length) setError("Images over 15 MB were left out.");
    } catch { setError("Couldn't read that image. Try a PNG or JPG."); }
    finally { setBusy(false); }
  };
  const onPaste = (e: React.ClipboardEvent) => {
    const imgs = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return;
    if (!e.clipboardData.types.includes("text/plain")) e.preventDefault();
    add(imgs);
  };
  return { files, busy, error, add, onPaste, remove: (i: number) => set(ref.current.filter((_, j) => j !== i)), clear: () => { set([]); setError(""); } };
}
export type Attach = ReturnType<typeof useAttach>;

/** Big drop area used in the "Raise a ticket" form. */
export function AttachZone({ att }: { att: Attach }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  return (
    <div className="field">
      <label>Screenshots <span className="muted" style={{ fontWeight: 400 }}>(optional, up to 4)</span></label>
      <div className={`tk-drop ${drag ? "on" : ""}`} role="button" tabIndex={0}
        onClick={() => input.current?.click()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); att.add([...e.dataTransfer.files]); }}>
        <ImagePlusIcon size={20} />
        <span><b>{att.busy ? "Adding…" : "Add a screenshot"}</b><span className="tk-drop-sub">Click, drag it here, or paste with Ctrl+V</span></span>
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { att.add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      {att.files.length > 0 && <Thumbs files={att.files} onRemove={att.remove} />}
      {att.error && <div className="xs" style={{ color: "var(--red)" }}>{att.error}</div>}
    </div>
  );
}

/** Image thumbnails; click one to see it full size. */
export function Thumbs({ files, onRemove, small }: { files: TicketFile[]; onRemove?: (i: number) => void; small?: boolean }) {
  const [view, setView] = useState<number | null>(null);
  const shown = files.filter((f) => f.url);
  return (
    <>
      <div className={`tk-thumbs ${small ? "sm" : ""}`}>
        {files.map((f, i) => (
          <figure key={i} className="tk-thumb">
            {f.url ? <button type="button" onClick={() => setView(shown.indexOf(f))} aria-label={`Open ${f.name}`}><img src={f.url} alt={f.name} /></button>
              : <div className="tk-nofile"><ImagePlusIcon size={18} /></div>}
            <figcaption title={f.name}>{f.name} · {kb(f.size)}</figcaption>
            {onRemove && <button type="button" className="tk-thumb-x" onClick={() => onRemove(i)} aria-label={`Remove ${f.name}`}><XIcon size={12} /></button>}
          </figure>
        ))}
      </div>
      {view !== null && view >= 0 && <ImageViewer files={shown} start={view} onClose={() => setView(null)} />}
    </>
  );
}

/** Full-screen image viewer: ← → to move, Esc to close. */
export function ImageViewer({ files, start, onClose }: { files: TicketFile[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  useEffect(() => {
    // capture + stop, so Esc closes only the viewer and not the popup behind it
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "ArrowRight") setI((x) => Math.min(files.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [files.length, onClose]);
  const f = files[i];
  if (!f || typeof document === "undefined") return null;
  return createPortal(
    <div className="tk-view" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-label={f.name}>
      <div className="tk-view-bar">
        <b>{f.name}</b>
        {files.length > 1 && <span>{i + 1} / {files.length}</span>}
        <a className="btn sm" href={f.url} download={f.name}><DownloadIcon size={14} /> Download</a>
        <button className="btn sm" onClick={onClose}><XIcon size={14} /> Close</button>
      </div>
      {files.length > 1 && <button className="tk-view-nav prev" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous image"><ChevronLeftIcon size={22} /></button>}
      <img src={f.url} alt={f.name} onMouseDown={(e) => e.stopPropagation()} />
      {files.length > 1 && <button className="tk-view-nav next" disabled={i === files.length - 1} onClick={() => setI(i + 1)} aria-label="Next image"><ChevronRightIcon size={22} /></button>}
    </div>,
    document.body,
  );
}

/* ---------- conversation ---------- */
export function Thread({ tk, me }: { tk: Ticket; me: "client" | "support" }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [tk.id, tk.msgs.length]);
  return (
    <div className="tk-thread" ref={box}>
      {tk.msgs.map((m) => (
        <div key={m.id} className={`tk-msg ${m.from === me ? "me" : ""} ${m.from}`}>
          {m.from === "support" ? <span className="tk-ava sup" aria-hidden><LifeBuoyIcon size={15} /></span> : <span className="tk-ava" aria-hidden>{initials(m.who)}</span>}
          <div className="tk-bubble">
            <div className="tk-meta"><b>{m.from === "support" ? SUPPORT_NAME : m.who}</b><span>{whenText(m.at)}</span></div>
            {m.text && <div className="tk-text">{m.text}</div>}
            {m.files && <Thumbs files={m.files} small />}
          </div>
        </div>
      ))}
      {tk.status === "Resolved" && <div className="tk-sys"><CheckCircle2Icon size={14} /> Marked resolved · {whenText(tk.resolvedAt ?? tk.updatedAt)}</div>}
    </div>
  );
}

/** Reply box with screenshots (button, paste) and Ctrl+Enter to send. onSend returns false when it could not be saved. */
export function ReplyBox({ placeholder, buttons, onSend, quick, left }: {
  placeholder: string;
  buttons: { label: string; resolve?: boolean; primary?: boolean; icon?: ReactNode }[];
  onSend: (text: string, files: TicketFile[], resolve: boolean) => boolean;
  quick?: string[];
  left?: ReactNode;
}) {
  const [text, setText] = useState("");
  const att = useAttach();
  const can = (text.trim().length > 0 || att.files.length > 0) && !att.busy;
  const go = (resolve: boolean) => { if (can && onSend(text, att.files, resolve)) { setText(""); att.clear(); } };
  return (
    <div className="tk-reply">
      {quick && <div className="tk-quick">{quick.map((q) => <button key={q} type="button" className="chip" onClick={() => setText((x) => (x.trim() ? `${x.trim()} ${q}` : q))}>{q}</button>)}</div>}
      <textarea className="input" rows={3} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onPaste={att.onPaste}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(false); } }} />
      {att.files.length > 0 && <Thumbs files={att.files} onRemove={att.remove} small />}
      {att.error && <div className="xs" style={{ color: "var(--red)" }}>{att.error}</div>}
      <div className="tk-reply-bar">
        <label className="btn sm ghost" title="Add screenshots (or paste one with Ctrl+V)">
          <ImagePlusIcon size={15} /> {att.busy ? "Adding…" : "Screenshot"}
          <input type="file" accept="image/*" multiple hidden onChange={(e) => { att.add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
        <span className="xs muted tk-hint">Paste a screenshot with Ctrl+V</span>
        {left}
        <span className="tk-grow" />
        {buttons.map((b) => (
          <button key={b.label} type="button" className={`btn sm ${b.primary ? "primary" : ""}`} disabled={!can} onClick={() => go(!!b.resolve)}>{b.icon ?? <SendIcon size={14} />} {b.label}</button>
        ))}
      </div>
    </div>
  );
}

/** Details of a ticket as a small table (who, what, where, device…). */
export function TicketInfo({ tk, side }: { tk: Ticket; side: "client" | "support" }) {
  const rows: [string, ReactNode][] = [
    ...(side === "support" ? [["Company", <b key="c">{tk.client}</b>] as [string, ReactNode]] : []),
    ["Raised by", <>{tk.by.name} <span className="muted">· {tk.by.role}</span></>],
    ...(side === "support" ? [["Email", <a key="e" className="link" href={`mailto:${tk.by.email}`}>{tk.by.email}</a>] as [string, ReactNode]] : []),
    ["Type", tk.category],
    ["Where", tk.page || "—"],
    ...(tk.lead ? [["Lead", tk.lead] as [string, ReactNode]] : []),
    ...(side === "support" && tk.device ? [["Device", tk.device] as [string, ReactNode]] : []),
    ["Raised on", whenText(tk.createdAt)],
    ["Assigned to", side === "support" ? <b key="a">You (Super Admin)</b> : `${SUPPORT_NAME} (Super Admin)`],
  ];
  return <dl className="tk-info">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

/* ---------- raise a ticket ---------- */
export function RaiseTicketModal({ open, onClose, onRaised, pages, startPage }: {
  open: boolean; onClose: () => void; onRaised: (tk: Ticket) => void; pages: string[]; startPage?: string;
}) {
  const user = useUser();
  const toast = useToast();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [text, setText] = useState("");
  const [lead, setLead] = useState("");
  const att = useAttach();
  useEffect(() => {
    if (!open) return;
    setSubject(""); setCategory(""); setPage(startPage ?? ""); setPriority("Medium"); setText(""); setLead(""); att.clear();
  }, [open, startPage]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;
  const ready = subject.trim().length >= 5 && !!category && text.trim().length >= 10 && !att.busy;
  const missing = subject.trim().length < 5 ? "Write what went wrong" : !category ? "Choose the type of problem" : text.trim().length < 10 ? "Explain the problem in a line or two" : "";
  const send = () => {
    if (!ready) return;
    const tk = raiseTicket({
      client: MY_COMPANY, by: { name: user.name, role: ROLE_NAME[user.role] ?? user.role, email: user.email },
      subject, category, priority, page: page || "Not sure", lead, device: deviceText(), text, files: att.files,
    });
    if (!tk) { toast({ title: "Couldn't save the screenshots", sub: "Browser storage is full in this demo. Remove a screenshot and try again." }); return; }
    toast({ title: `Ticket ${tk.id} sent to LeadPilot support`, sub: "You'll see the reply in Support Tickets" });
    onRaised(tk);
  };
  return (
    <Modal open={open} onClose={onClose} title="Raise a ticket" sub="Tell us what went wrong. It goes straight to LeadPilot support."
      footer={<>
        <span className="small muted">{missing}</span>
        <button className="btn ml-auto" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ready} onClick={send}><SendIcon size={15} /> Send ticket</button>
      </>}>
      <div className="col tk-form" style={{ gap: 12 }} onPaste={att.onPaste}>
        <div className="field">
          <label>What went wrong? *</label>
          <input className="input" autoFocus value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Leads from the Diwali form are not coming" />
        </div>
        <div className="grid g2">
          <div className="field"><label>Type of problem *</label><Select value={category} onChange={setCategory} placeholder="Choose…" options={CATEGORIES} /></div>
          <div className="field"><label>Where did it happen?</label><Select value={page} onChange={setPage} placeholder="Choose a page…" options={[...pages, "Somewhere else"]} /></div>
        </div>
        <div className="field">
          <label>How urgent?</label>
          <div className="tk-urg" role="radiogroup" aria-label="How urgent">
            {PRIORITIES.map((p) => (
              <button key={p.value} type="button" role="radio" aria-checked={priority === p.value} className={`tk-urg-b ${p.value.toLowerCase()} ${priority === p.value ? "on" : ""}`} onClick={() => setPriority(p.value)}>
                {p.value === "Urgent" && <FlameIcon size={13} />}{p.value}
              </button>
            ))}
          </div>
          <div className="xs muted">{PRIORITIES.find((p) => p.value === priority)?.hint}</div>
        </div>
        <div className="field">
          <label>Explain the problem *</label>
          <textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"What did you do, what did you expect, and what happened instead?\nTip: paste a screenshot here with Ctrl+V."} />
        </div>
        <AttachZone att={att} />
        <div className="field">
          <label>Lead name or phone <span className="muted" style={{ fontWeight: 400 }}>(if it is about one lead)</span></label>
          <input className="input" value={lead} onChange={(e) => setLead(e.target.value)} placeholder="e.g. Ravi Kulkarni or 98xxxx4410" />
        </div>
        <div className="tk-sendinfo"><InfoIcon size={14} /> Sent with your name ({user.name}, {ROLE_NAME[user.role]}), company, page and browser, so support can help faster.</div>
      </div>
    </Modal>
  );
}

/** One ticket in a list (client and Super Admin). */
export function TicketRow({ t, on, unread, onClick, meta, side }: { t: Ticket; on: boolean; unread: boolean; onClick: () => void; meta: string; side: "client" | "support" }) {
  const imgs = t.msgs.reduce((a, m) => a + (m.files?.length ?? 0), 0);
  return (
    <button type="button" className={`tk-row ${on ? "on" : ""} ${unread ? "unread" : ""}`} onClick={onClick}>
      <div className="tk-row-top">
        <span className="tk-id">{t.id}</span>
        {unread && <span className="tk-new">{side === "client" ? "New reply" : "New"}</span>}
        <span className="tk-when">{whenText(t.updatedAt)}</span>
      </div>
      <b className="tk-row-sub">{t.subject}</b>
      <div className="tk-row-meta">{meta}</div>
      <div className="tk-row-tags">
        <TkStatus s={t.status} side={side} />
        {(t.priority === "High" || t.priority === "Urgent") && <TkPriority p={t.priority} />}
        <span className="tk-row-n"><MessageSquareIcon size={12} /> {t.msgs.length}{imgs > 0 && <><ImageIcon size={12} /> {imgs}</>}</span>
      </div>
    </button>
  );
}

/* ---------- Super Admin dashboard card ---------- */
export function SupportCard() {
  const list = useTickets();
  const week = Date.now() - 7 * 864e5;
  const rows: [string, number, string][] = [
    ["Need your reply", list.filter((t) => t.status === "Open").length, "var(--red)"],
    ["Urgent or high, not resolved", list.filter((t) => t.status !== "Resolved" && (t.priority === "Urgent" || t.priority === "High")).length, "var(--amber)"],
    ["Waiting for client", list.filter((t) => t.status === "Waiting for client").length, "var(--ink)"],
    ["Resolved in last 7 days", list.filter((t) => t.status === "Resolved" && new Date(t.resolvedAt ?? t.updatedAt).getTime() > week).length, "var(--green)"],
  ];
  return (
    <Card title="Support tickets" right={<Link className="link small" href="/super/tickets">Open →</Link>}>
      {rows.map(([k, v, c]) => <div key={k} className="kv"><span>{k}</span><span style={{ color: v ? c : undefined, fontWeight: 700 }}>{v}</span></div>)}
    </Card>
  );
}
