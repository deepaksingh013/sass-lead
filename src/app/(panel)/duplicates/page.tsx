"use client";

import { useState } from "react";
import { CheckCircle2Icon, ChevronDownIcon, ChevronUpIcon, CopyIcon, PhoneIcon, SearchIcon, Undo2Icon } from "lucide-react";
import { Page } from "@/components/shell";
import { Badge, Note } from "@/components/ui";
import { Modal, useToast } from "@/components/interactive";
import type { Tone } from "@/lib/data";
import { SearchBox } from "@/components/search";

type Copy = { campaign: string; status: string; tone: Tone; agent: string; added: string; calls: number };
type Dup = { num: string; name: string; copies: Copy[] };

const DUPS: Dup[] = [
  { num: "+91 70709 25xxx", name: "Ravi Kulkarni", copies: [
    { campaign: "Skyline Heights – Facebook", status: "New", tone: "blue", agent: "Priya", added: "18 Dec", calls: 0 },
    { campaign: "Skyline Heights – Facebook", status: "Not Connected", tone: "gray", agent: "Karan", added: "14 Dec", calls: 2 },
    { campaign: "Skyline Heights – Instagram", status: "Not Connected", tone: "gray", agent: "Fatima", added: "12 Dec", calls: 1 },
    { campaign: "Skyline Heights – Instagram", status: "Not Connected", tone: "gray", agent: "Sneha", added: "10 Dec", calls: 3 },
  ] },
  { num: "+91 99601 22xxx", name: "Anita Rao", copies: [
    { campaign: "Skyline Heights – Instagram", status: "Interested", tone: "green", agent: "Priya", added: "17 Dec", calls: 4 },
    { campaign: "Skyline Heights – Facebook", status: "Not Connected", tone: "gray", agent: "Arjun", added: "11 Dec", calls: 2 },
    { campaign: "Green Park – Facebook", status: "New", tone: "blue", agent: "—", added: "02 Dec", calls: 0 },
  ] },
  { num: "+91 63501 73xxx", name: "Deepak Singh", copies: [
    { campaign: "Skyline Heights – Facebook", status: "Call Back", tone: "violet", agent: "Karan", added: "17 Dec", calls: 2 },
    { campaign: "Skyline Heights – Instagram", status: "Not Interested", tone: "red", agent: "Rohit", added: "09 Dec", calls: 1 },
  ] },
  { num: "+91 73280 42xxx", name: "Kavya N.", copies: [
    { campaign: "Skyline Heights – Instagram", status: "New", tone: "blue", agent: "Sneha", added: "16 Dec", calls: 0 },
    { campaign: "Skyline Heights – Facebook", status: "Not Connected", tone: "gray", agent: "Arjun", added: "08 Dec", calls: 2 },
  ] },
  { num: "+91 78199 19xxx", name: "Mohit Gupta", copies: [
    { campaign: "Skyline Heights – Instagram", status: "Interested", tone: "green", agent: "Fatima", added: "15 Dec", calls: 3 },
    { campaign: "Skyline Heights – Facebook", status: "Not Connected", tone: "gray", agent: "Karan", added: "05 Dec", calls: 2 },
    { campaign: "Skyline Heights – Facebook", status: "Not Connected", tone: "gray", agent: "Priya", added: "01 Dec", calls: 1 },
  ] },
];
const TOTAL_NUMBERS = 535;
const TOTAL_EXTRA = 551;

export default function Duplicates() {
  const toast = useToast();
  const [fixed, setFixed] = useState<Record<string, number>>({}); // num -> kept copy index
  const [open, setOpen] = useState<string | null>(null);
  const [keep, setKeep] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);

  const fixedCount = Object.keys(fixed).length;
  const allFixed = fixedCount >= DUPS.length;
  const shown = DUPS.filter((d) => (d.num + d.name).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")));

  const fix = (d: Dup, idx: number) => {
    const before = fixed;
    setFixed({ ...fixed, [d.num]: idx });
    setOpen(null);
    toast({
      title: `${d.name}: kept 1, removed ${d.copies.length - 1}`,
      sub: "Calls and recordings moved to the lead you kept",
      actions: [{ label: "Undo", light: true, onClick: () => setFixed(before) }],
    });
  };

  const fixAll = () => {
    const before = fixed;
    setFixed(Object.fromEntries(DUPS.map((d) => [d.num, fixed[d.num] ?? 0])));
    setConfirmAll(false);
    toast({ title: `Fixed ${TOTAL_NUMBERS} numbers`, sub: `${TOTAL_EXTRA} extra copies removed. Newest copy kept each time.`, actions: [{ label: "Undo", light: true, onClick: () => setFixed(before) }] });
  };

  return (
    <Page title="Duplicate Leads" crumb="Acme Realty / Leads / Duplicates">
      {/* What is this + fix all */}
      <div className="card row" style={{ gap: 18, padding: 20, borderWidth: 2, borderColor: allFixed ? "var(--green)" : "#fcd34d", background: allFixed ? "#f0fdf4" : "#fffbeb" }}>
        <span style={{ width: 52, height: 52, borderRadius: 14, display: "inline-flex", alignItems: "center", justifyContent: "center", background: allFixed ? "#dcfce7" : "#fef3c7", color: allFixed ? "var(--green)" : "#b45309" }}>
          {allFixed ? <CheckCircle2Icon size={26} /> : <CopyIcon size={26} />}
        </span>
        <div style={{ flex: 1 }}>
          {allFixed ? (
            <><b style={{ fontSize: 18 }}>All clean! No duplicate leads.</b><div className="muted small">Every phone number is saved only once now.</div></>
          ) : (
            <>
              <b style={{ fontSize: 18 }}>{TOTAL_NUMBERS - fixedCount} phone numbers are saved more than once</b>
              <div className="muted small" style={{ marginTop: 2 }}>The same customer came in again (e.g. filled the Meta form twice). Keep one copy and remove the extras, so two agents don&apos;t call the same person.</div>
            </>
          )}
        </div>
        {!allFixed && <button className="btn primary" style={{ padding: "11px 20px", fontSize: 14 }} onClick={() => setConfirmAll(true)}><CheckCircle2Icon size={16} /> Fix all automatically</button>}
      </div>

      {/* Search */}
      <SearchBox value={q} onChange={setQ} placeholder="Search by phone number or name" />

      {/* Cards */}
      <div className="col" style={{ gap: 10 }}>
        {shown.map((d) => {
          const isFixed = d.num in fixed;
          const isOpen = open === d.num;
          const pick = keep[d.num] ?? 0;
          return (
            <div key={d.num} className="card" style={{ padding: 0, overflow: "hidden", borderColor: isOpen ? "var(--primary)" : undefined }}>
              <div className="row" style={{ padding: "14px 16px", gap: 14 }}>
                <span className="avatar" style={{ background: isFixed ? "#dcfce7" : "var(--primary-soft)", color: isFixed ? "var(--green)" : "var(--primary)" }}>
                  {isFixed ? <CheckCircle2Icon size={17} /> : <PhoneIcon size={16} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 15 }}>{d.name}</b> <span className="muted small">· {d.num}</span>
                  <div className="small muted">
                    {isFixed ? <>Kept the copy in <b>{d.copies[fixed[d.num]].campaign}</b></> : <>Saved <b style={{ color: "#b45309" }}>{d.copies.length} times</b> · in {new Set(d.copies.map((c) => c.campaign)).size} campaign{new Set(d.copies.map((c) => c.campaign)).size > 1 ? "s" : ""}</>}
                  </div>
                </div>
                {isFixed ? (
                  <>
                    <Badge tone="green">Fixed</Badge>
                    <button className="btn sm ghost" onClick={() => { const f = { ...fixed }; delete f[d.num]; setFixed(f); }}><Undo2Icon size={14} /> Undo</button>
                  </>
                ) : (
                  <>
                    <button className="btn sm" onClick={() => setOpen(isOpen ? null : d.num)}>{isOpen ? <>Close <ChevronUpIcon size={14} /></> : <>Choose which to keep <ChevronDownIcon size={14} /></>}</button>
                    <button className="btn sm primary" onClick={() => fix(d, 0)}>Keep newest</button>
                  </>
                )}
              </div>

              {isOpen && !isFixed && (
                <div style={{ borderTop: "1px solid var(--line)", background: "#f8fafc", padding: 16 }}>
                  <div className="small b" style={{ marginBottom: 10 }}>Which one do you want to keep?</div>
                  <div className="grid g2" style={{ gap: 10 }}>
                    {d.copies.map((c, i) => (
                      <button key={i} type="button" onClick={() => setKeep({ ...keep, [d.num]: i })} className="card"
                        style={{ textAlign: "left", cursor: "pointer", padding: 12, borderWidth: 2, borderColor: pick === i ? "var(--primary)" : "var(--line)", background: pick === i ? "#eef2ff" : "#fff" }}>
                        <div className="row" style={{ gap: 8 }}>
                          <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${pick === i ? "var(--primary)" : "#cbd5e1"}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                            {pick === i && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--primary)" }} />}
                          </span>
                          <b className="small" style={{ flex: 1 }}>{c.campaign}</b>
                          {i === 0 && <Badge tone="blue">Newest</Badge>}
                        </div>
                        <div className="row small muted" style={{ gap: 8, marginTop: 8, marginLeft: 26 }}>
                          <Badge tone={c.tone}>{c.status}</Badge>
                          <span>Agent: {c.agent}</span><span>· Added {c.added}</span><span>· {c.calls} call{c.calls === 1 ? "" : "s"}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="row" style={{ marginTop: 14 }}>
                    <span className="small muted">The other {d.copies.length - 1} will be removed. Their calls &amp; recordings move to the one you keep.</span>
                    <button className="btn primary ml-auto" onClick={() => fix(d, pick)}>Keep this one, remove {d.copies.length - 1}</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {shown.length === 0 && <div className="card muted small" style={{ textAlign: "center", padding: 30 }}>No duplicates found for “{q}”.</div>}
      </div>

      {!allFixed && <div className="xs muted" style={{ textAlign: "center" }}>Showing {DUPS.length} of {TOTAL_NUMBERS} numbers</div>}

      <Note tone="green">Nothing is lost. When you remove a copy, its calls, recordings and notes are moved to the lead you keep. New duplicates from Meta are caught automatically.</Note>

      <Modal open={confirmAll} onClose={() => setConfirmAll(false)} size="sm" title="Fix all duplicates?"
        footer={<><button className="btn" onClick={() => setConfirmAll(false)}>Cancel</button><button className="btn primary" onClick={fixAll}>Yes, fix all</button></>}>
        <div className="col" style={{ gap: 10 }}>
          <div className="small">For each of the <b>{TOTAL_NUMBERS - fixedCount} numbers</b>, we will:</div>
          <div className="row small" style={{ gap: 8 }}><CheckCircle2Icon size={16} color="var(--green)" /> Keep the <b>newest</b> copy</div>
          <div className="row small" style={{ gap: 8 }}><CheckCircle2Icon size={16} color="var(--green)" /> Remove the {TOTAL_EXTRA} extra copies</div>
          <div className="row small" style={{ gap: 8 }}><CheckCircle2Icon size={16} color="var(--green)" /> Move all calls &amp; recordings to the kept lead</div>
          <div className="xs muted">You can undo this right after.</div>
        </div>
      </Modal>
    </Page>
  );
}
