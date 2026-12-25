"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangleIcon, FileTextIcon, MailIcon, PaperclipIcon, SendIcon, XIcon } from "lucide-react";
import { useUser } from "@/components/shell";
import { Modal } from "@/components/interactive";
import { ALL_LEADS, LEAD_EMAILS } from "@/lib/data";
import { resolveFrom, useEmailSettings, type SendFrom } from "@/lib/email-settings";
import { fillTemplate, useEmailTemplates } from "@/lib/email-templates";
import { Select } from "@/components/select";


/** One-line "From:" shown in compose & settings. */
export function FromLine({ from }: { from: SendFrom }) {
  const tone = from.via === "personal" ? "#16a34a" : from.via === "domain" ? "var(--primary)" : from.via === "fallback" ? "#b45309" : "var(--red)";
  const label = from.via === "personal" ? (from.provider === "google" ? "Your Gmail" : "Your Outlook") : from.via === "domain" ? "Company ID" : from.via === "fallback" ? "LeadPilot fallback" : "Cannot send";
  return (
    <div className="row" style={{ gap: 8, padding: "8px 12px", borderRadius: 10, background: "#f8fafc", border: "1px solid var(--line)" }}>
      <span className="xs muted b">FROM</span>
      <b className="small">{from.display}</b>
      {from.address && <span className="small muted">&lt;{from.address}&gt;</span>}
      <span className="badge ml-auto" style={{ background: "#fff", border: `1px solid ${tone}`, color: tone }}>{label}</span>
    </div>
  );
}

export function ComposeEmail({ open, onClose, leadId, onSent }: {
  open: boolean; onClose: () => void; leadId?: string | null;
  onSent: (e: { leadId: string; subject: string; body: string; files: string[]; from: SendFrom }) => void;
}) {
  const user = useUser();
  const me = user?.name ?? "Priya Sharma";
  const isAgent = user?.role === "agent";
  const settings = useEmailSettings();
  const from = resolveFrom(settings, me);

  const [to, setTo] = useState(leadId ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setTo(leadId ?? ""); setSubject(""); setBody(""); setFiles([]); } }, [open, leadId]);

  const pickFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const names = Array.from(list).map((f) => f.name);
    setFiles((prev) => [...prev, ...names.filter((n) => !prev.includes(n))]);
  };

  const lead = ALL_LEADS.find((l) => l.id === to);
  const fill = (s: string) => s.replaceAll("{name}", lead ? lead.name.split(" ")[0] : "there").replaceAll("{agent}", me);
  const templates = useEmailTemplates();
  const useTemplate = (name: string) => { const t = templates.find((x) => x.name === name)!; setSubject(fill(t.subject)); setBody(fill(t.body)); setFiles(t.files); };
  const blocked = from.via === "blocked";

  return (
    <Modal open={open} onClose={onClose} size="lg" title={lead ? `Email ${lead.name}` : "New email"}
      footer={<>
        <input ref={fileRef} type="file" multiple hidden onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} />
        <button className="btn sm ghost" onClick={() => fileRef.current?.click()}><PaperclipIcon size={14} /> Attach file</button>
        <button className="btn sm ghost" disabled={files.includes("Skyline_Brochure.pdf")} onClick={() => setFiles([...files, "Skyline_Brochure.pdf"])}><FileTextIcon size={14} /> Brochure</button>
        <button className="btn ml-auto" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={blocked || !to || !subject.trim() || !body.trim()} onClick={() => onSent({ leadId: to, subject, body, files, from })}><SendIcon size={14} /> Send email</button>
      </>}>
      <div className="col" style={{ gap: 12 }}>
        <FromLine from={from} />
        {from.via !== "personal" && from.note && (
          <div className="row xs" style={{ gap: 6, color: blocked ? "var(--red)" : "#b45309" }}>
            <AlertTriangleIcon size={14} /> {from.note} {blocked && <Link href="/email" className="link xs">Reconnect</Link>}
          </div>
        )}
        <div className="field">
          <label>To</label>
          <Select options={[...ALL_LEADS.filter((l) => !isAgent || l.owner === me || l.id === leadId).map((l) => ({ value: String(l.id), label: `${l.name} · ${LEAD_EMAILS[l.id]}` }))]} value={to} onChange={(v) => setTo(v)} placeholder="Choose a lead…" />
        </div>
        <div className="field">
          <label>Use a template (optional)</label>
          <div className="row" style={{ gap: 6 }}>{templates.map((t) => <button key={t.name} className="chip" onClick={() => useTemplate(t.name)}><MailIcon size={13} /> {t.name}</button>)}</div>
        </div>
        <div className="field"><label>Subject</label><input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Skyline Heights – brochure" /></div>
        <div className="field"><label>Message</label><textarea className="input" rows={8} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" /></div>
        {files.length > 0 && (
          <div className="row" style={{ gap: 6 }}>{files.map((f) => <span key={f} className="chip on" style={{ cursor: "default" }}><FileTextIcon size={13} /> {f} <button className="link" style={{ display: "inline-flex" }} onClick={() => setFiles(files.filter((x) => x !== f))}><XIcon size={12} /></button></span>)}</div>
        )}
        <div className="xs muted">Replies come back into LeadPilot on this lead&apos;s timeline.</div>
      </div>
    </Modal>
  );
}
