"use client";

import { useState } from "react";
import { Avatar, Badge, Bar, Note, StatusBadge, StatusDot, Transcript } from "./ui";
import { Chips, Drawer, Modal, Player, Toggle, ToggleRow } from "./interactive";
import { CAMPAIGNS, GEETA_CALLS, GEETA_TRANSCRIPT, RAVI_TRANSCRIPT, RAVI_TRANSCRIPT_EN, STATUSES, type Lead } from "@/lib/data";
import { useTeam } from "@/lib/team";
import { ArrowLeftRightIcon, CheckIcon, DownloadIcon, PlayIcon, SearchIcon, UploadIcon } from "lucide-react";
import { Select } from "@/components/select";

/* -------- 30 · Recordings popup -------- */
export function RecordingsModal({ lead, campaign, onClose, onUpdate }: { lead: Lead; campaign: string; onClose: () => void; onUpdate: () => void }) {
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState("Transcript");
  const [lang, setLang] = useState("Hinglish");
  const calls = GEETA_CALLS.slice(0, Math.max(1, lead.recordings));
  return (
    <Modal open onClose={onClose} size="lg" title={`Recordings — ${lead.name}`} sub={`${lead.mobile} · ${campaign} · assigned to ${lead.owner}`}
      footer={<><span className="xs muted">Transcript by Sarvam on this company&apos;s own key · numbers like OTP are hidden</span><button className="btn ml-auto"><DownloadIcon size={14} /> Download</button><button className="btn primary" onClick={onUpdate}>Update this lead</button></>}>
      <div className="grid" style={{ gridTemplateColumns: "250px 1fr" }}>
        <div className="col" style={{ gap: 8 }}>
          <div className="small b">{calls.length} calls · newest first</div>
          {calls.map((c, i) => (
            <button key={c.when} onClick={() => setSel(i)} className="card" style={{ padding: 10, textAlign: "left", cursor: "pointer", borderColor: sel === i ? "#6366f1" : undefined, background: sel === i ? "#eef2ff" : undefined }}>
              <div className="row between"><b className="small"><PlayIcon size={14} /> {c.when}</b><span className="xs muted">{c.len}</span></div>
              <div className="row mt8 xs muted">by {c.by} · <StatusBadge id={c.status} /></div>
            </button>
          ))}
          <div className="xs muted">Only calls with a recording are listed. Missing recording? Shown as &quot;No audio&quot; with the reason.</div>
        </div>
        <div className="col" style={{ gap: 10 }}>
          <div className="card" style={{ padding: 12 }}>
            <Player duration={calls[sel].len} start="0:00" />
            <div className="xs muted mt8">{calls[sel].when} · {calls[sel].by} · {calls[sel].len} · Airtel IQ</div>
          </div>
          <div className="row">
            {["Transcript", "Summary"].map((t) => <button key={t} className={`chip ${tab === t ? "soft-on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
            <span className="ml-auto" />
            {["Hinglish", "English"].map((t) => <button key={t} className={`chip ${lang === t ? "soft-on" : ""}`} onClick={() => setLang(t)}>{t}</button>)}
          </div>
          {tab === "Transcript" ? (
            <div className="card" style={{ padding: 8 }}><Transcript lines={GEETA_TRANSCRIPT} agentInitial="S" /></div>
          ) : (
            <div className="card small">Customer wants a 2BHK in Andheri. Loan approval is pending; asked us to call next week. Agent promised a call on 24 Dec.</div>
          )}
          <Note tone="blue"><b>Agent note:</b> Wants 2BHK in Andheri; loan approval pending — asked to call next week. <b>Follow-up:</b> 24 Dec.</Note>
        </div>
      </div>
    </Modal>
  );
}

/* -------- 31 · Update popup (dynamic statuses) -------- */
export { UpdateLeadModal } from "./update-lead-modal";

/* -------- user picker grid -------- */


/* -------- 34 / 46 · Assign many -------- */

/* -------- 33 · Assign one (centered modal with role / team / branch filters) -------- */
export function AssignOnePopover({ lead, onClose, onDone }: { lead: Lead; onClose: () => void; onDone: (to: string) => void }) {
  const { roles, members } = useTeam();
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? "Member";
  const roleColor = (id: string) => roles.find((r) => r.id === id)?.color ?? "#64748b";
  const [to, setTo] = useState(lead.owner ?? "");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("All");
  const [team, setTeam] = useState("All");
  const [branch, setBranch] = useState("All");
  const statusName = STATUSES.find((s) => s.id === lead.status)?.name;

  const people = members.filter((m) => m.active && m.roleId !== "admin");
  const roleOpts = ["All", ...roles.filter((r) => r.id !== "admin" && people.some((m) => m.roleId === r.id)).map((r) => r.name)];
  const teamOpts = ["All", ...Array.from(new Set(people.map((m) => m.team).filter((t) => t && t !== "—")))];
  const branchOpts = ["All", ...Array.from(new Set(people.map((m) => m.branch).filter(Boolean)))];
  const list = people.filter((m) =>
    (role === "All" || roleName(m.roleId) === role) &&
    (team === "All" || m.team === team) &&
    (branch === "All" || m.branch === branch) &&
    m.name.toLowerCase().includes(q.toLowerCase()));
  const anyFilter = role !== "All" || team !== "All" || branch !== "All";
  const showUnassigned = "unassigned".includes(q.toLowerCase());

  return (
    <Modal open onClose={onClose} size="sm"
      title="Assign lead"
      sub={<>{lead.name} · now with <b>{lead.owner ?? "nobody"}</b> · {statusName}</>}
      footer={<>
        <button className="btn sm ml-auto" onClick={onClose}>Cancel</button>
        <button className="btn primary sm" disabled={!to || to === lead.owner} onClick={() => onDone(to)}>
          {to && to !== "Unassigned" ? `Assign to ${to.split(" ")[0]}` : "Assign"}
        </button>
      </>}>
      <div className="input-ico">
        <SearchIcon size={15} />
        <input className="input" placeholder="Search by name…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <div className="assign-filters">
        <Select label="Role" value={role} onChange={setRole} options={roleOpts} />
        <Select label="Team" value={team} onChange={setTeam} options={teamOpts} />
        <Select label="Branch" value={branch} onChange={setBranch} options={branchOpts} />
        {anyFilter && <button className="link xs" onClick={() => { setRole("All"); setTeam("All"); setBranch("All"); }}>Clear</button>}
      </div>
      <div className="assign-count xs muted">{list.length} {list.length === 1 ? "person" : "people"}{anyFilter ? " match" : ""}</div>
      <div className="assign-list">
        {list.length === 0 && !showUnassigned && <div className="xs muted" style={{ padding: "8px 2px" }}>No one matches these filters.</div>}
        {list.map((m) => (
          <button key={m.id} className={`assign-opt ${to === m.name ? "on" : ""}`} onClick={() => setTo(m.name)}>
            <Avatar name={m.name} size="sm" />
            <div className="assign-opt-t">
              <div className="small b row" style={{ gap: 6 }}>{m.name}{m.leave && <span className="badge t-amber">On leave</span>}</div>
              <div className="xs muted">
                <span className="assign-role" style={{ color: roleColor(m.roleId) }}>{roleName(m.roleId)}</span>
                {m.team && m.team !== "—" ? ` · ${m.team}` : ""} · {m.leads} leads
              </div>
            </div>
            {to === m.name && <CheckIcon size={16} className="assign-opt-ck" />}
          </button>
        ))}
        {showUnassigned && (
          <button className={`assign-opt ${to === "Unassigned" ? "on" : ""}`} onClick={() => setTo("Unassigned")}>
            <Avatar name="U" size="sm" />
            <div className="assign-opt-t"><div className="small b">Unassigned</div><div className="xs muted">keep in the pool</div></div>
            {to === "Unassigned" && <CheckIcon size={16} className="assign-opt-ck" />}
          </button>
        )}
      </div>
      <div className="assign-opts">
        <ToggleRow on>Keep status {statusName}</ToggleRow>
        <ToggleRow on>Move follow-up to new owner</ToggleRow>
      </div>
    </Modal>
  );
}

/* -------- 36 · Transfer selected to campaign -------- */
export function TransferToCampaignModal({ count, onClose, onDone }: { count: number; onClose: () => void; onDone: (dest: string, moved: number) => void }) {
  const [dest, setDest] = useState("skyline-ig");
  const [status, setStatus] = useState("Set to New");
  const [owner, setOwner] = useState("Unassigned");
  const [dups, setDups] = useState(true);
  const moved = count - 2 + (dups ? 1 : 0);
  const destName = CAMPAIGNS.find((c) => c.id === dest)!.name;
  return (
    <Modal open onClose={onClose} size="lg" title={`Transfer ${count} leads to another campaign`} sub="Pick the campaign and what happens to status and owner"
      footer={<><span className="xs muted">You can undo this for 24 hours</span><button className="btn ml-auto" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onDone(destName, moved)}><ArrowLeftRightIcon size={14} /> Move {moved} leads</button></>}>
      <Note tone="blue"><b>{count} leads selected</b> · from Skyline Heights – Facebook (3), Green Park – Facebook (3), Old Leads 2025 (2) · statuses: Interested 2, Holding 2, Pending 2, Call Back 1, Not Interested 1</Note>
      <div className="small b">Move to campaign</div>
      <div className="grid g2" style={{ gap: 8 }}>
        {[...CAMPAIGNS].reverse().map((c) => (
          <label key={c.id} className="card row nowrap" style={{ padding: 12, cursor: "pointer", borderColor: dest === c.id ? "#6366f1" : undefined, background: dest === c.id ? "#eef2ff" : undefined }}>
            <input type="radio" name="dest" checked={dest === c.id} onChange={() => setDest(c.id)} />
            <div><b>{c.name}</b><div className="xs muted">{c.total.toLocaleString("en-IN")} leads</div></div>
          </label>
        ))}
      </div>
      <div className="grid g2">
        <div className="field"><label>Status after moving</label><Chips options={["Keep current", "Set to New", "Choose…"]} value="Set to New" soft onChange={(v) => setStatus(v[0])} /></div>
        <div className="field"><label>Assign in new campaign</label><Chips options={["Keep same person", "Unassigned", "Pick users…"]} value="Unassigned" soft onChange={(v) => setOwner(v[0])} /></div>
      </div>
      <div className="grid g2">
        <ToggleRow on>Keep calls, recordings, transcripts &amp; remarks on the lead</ToggleRow>
        <ToggleRow sub="Off = follow-ups stay with the lead">Cancel pending follow-ups</ToggleRow>
        <div className="toggle-row"><Toggle on={dups} onChange={setDups} /><div>Move duplicates of these numbers too<div className="xs muted">+1 copy found in Green Park – Facebook</div></div></div>
        <ToggleRow on>Notify current owners</ToggleRow>
      </div>
      <Note tone="amber">2 leads are already in {destName} (same number) — they will be <b>skipped</b>, not copied twice.</Note>
      <Note tone="blue"><b>Preview:</b> {moved} leads move ({count - 2} selected{dups ? " + 1 duplicate" : ""}) · 2 skipped · status: {status} · {owner.toLowerCase()} in destination.</Note>
    </Modal>
  );
}

/* -------- 48 · Transfer popup by status & count -------- */
export function TransferByStatusModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [statuses, setStatuses] = useState(["pending", "callback", "notconnected", "holding"]);
  const [n, setN] = useState(500);
  const counts: Record<string, number> = { new: 0, pending: 158, callback: 46, notconnected: 4402, interested: 7514, holding: 51, notinterested: 3809 };
  const max = statuses.reduce((s, x) => s + (counts[x] ?? 0), 0);
  const take = Math.min(n, max);
  return (
    <Modal open onClose={onClose} size="lg" title="Transfer leads to another campaign" sub="Move leads in any status, with their history"
      footer={<><span className="xs muted">Undo available for 24 hours</span><button className="btn ml-auto" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!take} onClick={() => onDone(`${take + 6} leads transferred to Skyline Heights – Instagram`)}><ArrowLeftRightIcon size={14} /> Transfer {take + 6} leads</button></>}>
      <div className="field"><label>Which leads</label><Chips options={["Selected leads", "By status & count"]} value="By status & count" soft /></div>
      <div>
        <div className="small b">Statuses to move <span className="muted" style={{ fontWeight: 400 }}>(not only Pending — pick any)</span></div>
        <div className="tabs mt8">
          {STATUSES.filter((s) => s.column).map((s) => (
            <button key={s.id} className={`chip ${statuses.includes(s.id) ? "soft-on" : ""}`} onClick={() => setStatuses(statuses.includes(s.id) ? statuses.filter((x) => x !== s.id) : [...statuses, s.id])}>
              <StatusDot color={s.color} />{s.name} <b>{counts[s.id]}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="grid g3">
        <div className="field"><label>Number of leads</label><input className="input" type="number" value={n} onChange={(e) => setN(Number(e.target.value) || 0)} /><span className="xs muted">Up to {max.toLocaleString("en-IN")} leads in these statuses</span></div>
        <div className="field"><label>Destination campaign</label><Select options={["Skyline Heights \u2013 Instagram", "Green Park \u2013 Facebook", "Old Leads 2025"]} /></div>
        <div className="field"><label>Assign in destination to</label><Select options={["Unassigned", "Pick users\u2026"]} /></div>
      </div>
      <div className="grid g2">
        <ToggleRow on sub="Off = keep current status">Status after transfer: <b>New</b></ToggleRow>
        <ToggleRow on>Keep call history &amp; recordings on the lead</ToggleRow>
        <ToggleRow on sub="Same number in this campaign moves together">Move duplicates too</ToggleRow>
        <ToggleRow on>Oldest last activity first</ToggleRow>
      </div>
      <Note tone="blue"><b>Preview:</b> {take} leads → Skyline Heights – Instagram · 312 Not Connected, 140 Pending, 38 Call Back, 10 Holding · 6 duplicates added · 0 skipped.</Note>
    </Modal>
  );
}

/* -------- 46 · Assign popup (campaign) -------- */

/* -------- 35 · Transcript side panel -------- */
export function TranscriptDrawer({ lead, onClose, onPrev, onNext, onAction }: { lead: Lead; onClose: () => void; onPrev: () => void; onNext: () => void; onAction: (a: string) => void }) {
  const [lang, setLang] = useState("Hinglish");
  const [tab, setTab] = useState("Transcript");
  const [call, setCall] = useState(0);
  const calls = [["Today 04:12 pm · Priya", "3:42"], ["17 Dec 11:02 am · Priya", "0:48"], ["16 Dec 06:10 pm · Karan", "1:20"]].slice(0, Math.max(1, lead.recordings));
  return (
    <Drawer open onClose={onClose} title={<span className="row">{lead.name} <StatusBadge id={lead.status} /></span>} sub={`${lead.mobile} · ${lead.campaign} · ${lead.owner ?? "Unassigned"}`}
      footer={<><span className="xs muted">Sarvam transcript · numbers like OTP hidden</span><button className="btn sm ml-auto" onClick={() => onAction("assign")}>Assign</button><button className="btn sm" onClick={() => onAction("transfer")}>Transfer</button><button className="btn primary sm" onClick={() => onAction("update")}>Update lead</button></>}>
      <div className="row between"><b className="small">{calls.length} calls</b><span className="row"><button className="btn xs" onClick={onPrev}>↑ Prev</button><button className="btn xs" onClick={onNext}>↓ Next</button></span></div>
      {calls.map(([w, d], i) => (
        <button key={w} onClick={() => setCall(i)} className="card row between" style={{ padding: "9px 12px", cursor: "pointer", borderColor: call === i ? "#2b59ff" : undefined, background: call === i ? "#eef2ff" : undefined }}>
          <b className="small"><PlayIcon size={14} /> {w}</b><span className="small">{d}</span>
        </button>
      ))}
      <div className="card" style={{ padding: 10 }}><Player duration={calls[call][1]} start="0:00" speeds={["1.5x"]} /></div>
      <div className="row">
        {["Transcript", "Summary"].map((t) => <button key={t} className={`chip ${tab === t ? "soft-on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
        <span className="ml-auto" />
        {["Hinglish", "English"].map((t) => <button key={t} className={`chip ${lang === t ? "soft-on" : ""}`} onClick={() => setLang(t)}>{t}</button>)}
        <button className="chip"><SearchIcon size={14} /></button>
      </div>
      {tab === "Transcript" ? <div className="card" style={{ padding: 8 }}><Transcript lines={lang === "English" ? RAVI_TRANSCRIPT_EN : RAVI_TRANSCRIPT} /></div> : <div className="card small">2BHK in Andheri East, parking concern, wants brochure on WhatsApp, agreed to a call tomorrow 4:30 PM.</div>}
      <Note tone="blue"><b>Agent note:</b> Wants 2BHK Andheri E, asked about parking. Call tomorrow 4:30 pm.</Note>
    </Drawer>
  );
}

/* -------- 22 · Upload call recording -------- */
export function UploadRecordingModal({ lead, onClose, onSave }: { lead: { name: string; mobile: string; status: string }; onClose: () => void; onSave: () => void }) {
  const [stage, setStage] = useState<"empty" | "uploading" | "done">("done");
  const [type, setType] = useState("Outgoing");
  const startUpload = () => { setStage("uploading"); setTimeout(() => setStage("done"), 1200); };
  return (
    <Modal open onClose={onClose} title="Upload call recording" sub={`${lead.name} · from your phone or computer`}
      footer={<><span className="xs muted">Upload is linked to this lead and shown as &quot;Uploaded by Sneha&quot;</span><button className="btn ml-auto" onClick={onClose}>Cancel</button><button className="btn primary" disabled={stage !== "done"} onClick={onSave}>Save recording</button></>}>
      <div className="row nowrap">
        <Avatar name={lead.name[0]} />
        <div><div className="row"><b>{lead.name}</b><StatusBadge id={lead.status} /></div><div className="xs muted">{lead.mobile} · Skyline Heights – Facebook · status set today 04:12 pm</div></div>
      </div>
      <div className="dropzone" onClick={startUpload}>
        <div style={{ fontSize: 22 }}><UploadIcon size={14} /></div>
        <b>Drop the call recording here or click to choose</b>
        <div className="xs muted">mp3, m4a, wav, amr, aac, 3gp · up to 100 MB · one or more files</div>
      </div>
      {stage !== "empty" && (
        <div className="card" style={{ padding: 12 }}>
          <div className="row nowrap">
            <span style={{ fontSize: 22 }}>🎵</span>
            <div style={{ flex: 1 }}>
              <b className="small">Call_+919876544410_20261219_161130.m4a</b>
              <div className="xs muted">2.1 MB · 3:42 · recorded 19 Dec, 04:11 pm</div>
            </div>
            {stage === "done" ? <Badge tone="green">Uploaded ✓</Badge> : <Badge tone="blue">Uploading…</Badge>}
          </div>
          <div className="mt8"><Bar pct={stage === "done" ? 100 : 55} color="#16a34a" /></div>
        </div>
      )}
      {stage === "done" && <Note tone="blue"><CheckIcon size={14} /> Number in file name matches this lead (…4410) · ✓ recorded 1 min before your status update · ✓ not uploaded before</Note>}
      <div className="grid g3">
        <div className="field"><label>Call type</label><div className="tabs">{["Outgoing", "Incoming"].map((t) => <button key={t} className={`chip ${type === t ? "soft-on" : ""}`} onClick={() => setType(t)}>{t}</button>)}</div></div>
        <div className="field"><label>Call time (from file)</label><input className="input" defaultValue="19/12/2026 · 04:11 pm" /></div>
        <div className="field"><label>Duration</label><input className="input" defaultValue="3:42 (read from file)" readOnly /></div>
      </div>
      <ToggleRow on sub="transcript & summary ready in ~1 minute">Transcribe now (Sarvam)</ToggleRow>
    </Modal>
  );
}
