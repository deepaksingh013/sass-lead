"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CheckCircle2Icon, FileAudioIcon, Loader2Icon, PhoneIcon, SearchIcon, UploadCloudIcon, UserRoundSearchIcon, XIcon } from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Badge, Note } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { ALL_LEADS, type Lead } from "@/lib/data";
import { Select } from "@/components/select";

type Row = {
  id: string;
  file: string;
  size: string;
  number: string | null; // 10-digit number read from the file name
  leadId: string | null; // matched or chosen lead
  auto: boolean; // matched automatically
  state: "ready" | "uploading" | "done";
};

const SAMPLES: [string, string][] = [
  ["Call_+919820014410_20261219_104201.m4a", "1.2 MB"],
  ["Call recording 9711228820_20261219_1101.mp3", "2.4 MB"],
  ["+91 99210 41043 (Deepak) 2026-12-19 11-32.m4a", "3.1 MB"],
  ["call_8877117781_191226.amr", "0.8 MB"],
  ["Recording_9123456789_20261219.mp3", "1.6 MB"],
  ["AUD-20261219-WA0012.opus", "0.6 MB"],
];

/** Pull a 10-digit Indian mobile number out of a recorder's file name. */
function readNumber(name: string): string | null {
  const digits = name.replace(/[^\d+]/g, " ").split(/\s+/).join(" ");
  const joined = name.replace(/[\s\-()]/g, "");
  const m = joined.match(/(?:\+?91)?([6-9]\d{9})(?!\d)/) ?? digits.match(/([6-9]\d{9})/);
  return m ? m[1] : null;
}

/** Demo matching: lead numbers are masked like 98xxxx4410, so compare first 2 + last 4 digits. */
function findLead(num: string | null): Lead | undefined {
  if (!num) return undefined;
  return ALL_LEADS.find((l) => l.mobile.slice(0, 2) === num.slice(0, 2) && l.mobile.slice(-4) === num.slice(-4));
}

const fmtNum = (n: string) => `+91 ${n.slice(0, 5)} ${n.slice(5)}`;
const sizeOf = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function UploadRecordings() {
  const toast = useToast();
  const user = useUser();
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);

  const addFiles = (files: [string, string][]) => {
    const next = files.map(([file, size], i) => {
      const number = readNumber(file);
      const lead = findLead(number);
      return { id: `${Date.now()}-${i}`, file, size, number, leadId: lead?.id ?? null, auto: !!lead, state: "ready" as const };
    });
    setRows((r) => [...r.filter((x) => x.state !== "done"), ...next]);
  };

  const pending = rows.filter((r) => r.state !== "done");
  const ready = pending.filter((r) => r.leadId);
  const needsLead = pending.filter((r) => !r.leadId);
  const done = rows.filter((r) => r.state === "done");

  const setLead = (id: string, leadId: string) => setRows(rows.map((r) => (r.id === id ? { ...r, leadId: leadId || null } : r)));
  const remove = (id: string) => setRows(rows.filter((r) => r.id !== id));

  const upload = () => {
    const ids = ready.map((r) => r.id);
    setBusy(true);
    setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, state: "uploading" } : r)));
    setTimeout(() => {
      setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, state: "done" } : r)));
      setBusy(false);
      toast({ title: `${ids.length} recording${ids.length === 1 ? "" : "s"} added to leads`, sub: "Each one now shows on the lead's timeline. Transcripts in ~1 min." });
    }, 1600);
  };

  const leadName = (id: string | null) => ALL_LEADS.find((l) => l.id === id);

  return (
    <Page title="Upload Recordings" crumb="Acme Realty / Calls / Upload Recordings">
      <div className="muted" style={{ marginTop: -6 }}>
        Add call recordings from your phone. We read the <b>phone number in each file name</b> and add the recording to that lead automatically.
      </div>

      {/* How it works — 3 simple steps */}
      <div className="grid g3" style={{ gap: 10 }}>
        {[
          [UploadCloudIcon, "1. Add recordings", "Pick files from your phone or computer"],
          [SearchIcon, "2. We find the lead", "Number in the file name = number on the lead"],
          [CheckCircle2Icon, "3. Saved on the lead", "Recording + transcript appear on the lead"],
        ].map(([Icon, t, s]) => {
          const I = Icon as typeof UploadCloudIcon;
          return (
            <div key={String(t)} className="card row" style={{ gap: 12, padding: 14 }}>
              <span className="avatar" style={{ width: 40, height: 40 }}><I size={19} /></span>
              <div><b className="small">{String(t)}</b><div className="xs muted">{String(s)}</div></div>
            </div>
          );
        })}
      </div>

      {/* Drop zone */}
      <div
        className="dropzone"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(Array.from(e.dataTransfer.files).map((f) => [f.name, sizeOf(f.size)])); }}
        style={{ padding: 34, borderColor: drag ? "var(--primary)" : undefined, background: drag ? "#eef2ff" : undefined }}
      >
        <UploadCloudIcon size={34} color="var(--primary)" />
        <b style={{ fontSize: 16, marginTop: 6 }}>Drop recordings here</b>
        <div className="small muted">mp3, m4a, wav, amr, opus · up to 100 files at once</div>
        <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
          <button className="btn primary" onClick={() => input.current?.click()}><FileAudioIcon size={15} /> Choose files</button>
          <button className="btn" onClick={() => addFiles(SAMPLES)}>Try with sample files</button>
        </div>
        <input ref={input} type="file" multiple accept="audio/*,.amr,.opus,.m4a" hidden onChange={(e) => { addFiles(Array.from(e.target.files ?? []).map((f) => [f.name, sizeOf(f.size)])); e.target.value = ""; }} />
      </div>

      {/* Files to upload */}
      {pending.length > 0 && (
        <div className="card flush">
          <div className="row" style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
            <b>{pending.length} file{pending.length === 1 ? "" : "s"}</b>
            <Badge tone="green">{ready.length} matched</Badge>
            {needsLead.length > 0 && <Badge tone="amber">{needsLead.length} need a lead</Badge>}
            <button className="btn primary ml-auto" disabled={!ready.length || busy} onClick={upload}>
              {busy ? <><Loader2Icon size={15} style={{ animation: "spin 0.8s linear infinite" }} /> Adding…</> : <>Add {ready.length} to leads</>}
            </button>
          </div>
          <table className="tbl">
            <thead><tr><th>Recording</th><th>Number in file name</th><th>Lead</th><th /></tr></thead>
            <tbody>
              {pending.map((r) => {
                const lead = leadName(r.leadId);
                return (
                  <tr key={r.id} style={{ background: !r.leadId ? "#fffbeb" : undefined }}>
                    <td><div className="row nowrap" style={{ gap: 8 }}><FileAudioIcon size={16} color="var(--muted)" /><div><div className="small b" style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{r.file}</div><div className="xs muted">{r.size}</div></div></div></td>
                    <td>{r.number ? <span className="row nowrap small" style={{ gap: 6 }}><PhoneIcon size={13} />{fmtNum(r.number)}</span> : <span className="xs" style={{ color: "#b45309" }}>No number in name</span>}</td>
                    <td>
                      {r.state === "uploading" ? <span className="row small muted" style={{ gap: 6 }}><Loader2Icon size={14} style={{ animation: "spin 0.8s linear infinite" }} /> Adding…</span> : r.auto && lead ? (
                        <div className="row nowrap" style={{ gap: 8 }}>
                          <CheckCircle2Icon size={16} color="var(--green)" />
                          <div><b className="small">{lead.name}</b><div className="xs muted">{lead.campaign}</div></div>
                          <button className="link xs" onClick={() => setRows(rows.map((x) => (x.id === r.id ? { ...x, auto: false } : x)))}>change</button>
                        </div>
                      ) : (
                        <div className="row nowrap" style={{ gap: 6 }}>
                          <UserRoundSearchIcon size={16} color={r.leadId ? "var(--green)" : "#b45309"} />
                          <Select options={[{ value: "", label: String(r.number ? "No lead with this number — pick one" : "Pick the lead") }, ...ALL_LEADS.map((l) => ({ value: String(l.id), label: `${l.name} · ${l.mobile}` }))]} style={{ padding: "5px 8px", minWidth: 220 }} value={r.leadId ?? ""} onChange={(v) => setLead(r.id, v)} />
                        </div>
                      )}
                    </td>
                    <td>{r.state === "ready" && <button className="btn xs ghost" title="Remove" onClick={() => remove(r.id)}><XIcon size={14} /></button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Added */}
      {done.length > 0 && (
        <div className="card flush">
          <div className="row" style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}><CheckCircle2Icon size={17} color="var(--green)" /><b>Added to leads</b><span className="muted small">{done.length}</span></div>
          <table className="tbl">
            <tbody>{done.map((r) => {
              const lead = leadName(r.leadId)!;
              return (
                <tr key={r.id}>
                  <td className="small">{r.file}</td>
                  <td><b className="small">{lead.name}</b> <span className="xs muted">· {lead.mobile}</span></td>
                  <td><Badge tone="blue">Transcribing…</Badge></td>
                  <td><Link href={`/leads/${lead.id}`} className="btn xs">Open lead</Link></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}

      {rows.length === 0 && (
        <Note tone="blue">
          <b>Tip for agents:</b> turn on call recording in your phone&apos;s dialer. Most phones save files like <code>Call_+919820014410_20261219.m4a</code>. That number is how we find the lead. Files without a number (like WhatsApp audio) just need you to pick the lead.
        </Note>
      )}
      {user?.role !== "agent" && <div className="xs muted">Team Leaders and Admins see every agent&apos;s uploaded recordings in Call Logs &amp; Recordings.</div>}
    </Page>
  );
}
