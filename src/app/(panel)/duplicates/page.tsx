"use client";

import { useState } from "react";
import { CheckCircle2Icon, ChevronDownIcon, ChevronUpIcon, CopyIcon, LayersIcon, PhoneIcon, Undo2Icon, UsersIcon, WandSparklesIcon } from "lucide-react";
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
/** copies given to more than one agent: two people may call the same customer */
const manyAgents = (d: Dup) => new Set(d.copies.map((c) => c.agent).filter((a) => a !== "—")).size > 1;
const manyCampaigns = (d: Dup) => new Set(d.copies.map((c) => c.campaign)).size > 1;
const calledTwice = (d: Dup) => d.copies.filter((c) => c.calls > 0).length > 1;
type Show = "all" | "agents" | "campaigns" | "called";

export default function Duplicates() {
  const toast = useToast();
  const [fixed, setFixed] = useState<Record<string, number>>({}); // num -> kept copy index
  const [open, setOpen] = useState<string | null>(null);
  const [keep, setKeep] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);
  const [showOnly, setShowOnly] = useState<Show>("all");

  const fixedCount = Object.keys(fixed).length;
  const allFixed = fixedCount >= DUPS.length;
  const shown = DUPS.filter((d) => (showOnly === "all" || (showOnly === "agents" ? manyAgents(d) : showOnly === "campaigns" ? manyCampaigns(d) : calledTwice(d))) && (d.num + d.name).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")));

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
    <Page title="Duplicate Leads" count={TOTAL_NUMBERS - fixedCount} crumb="Acme Realty / Leads / Duplicates"
      actions={allFixed ? undefined : <button className="btn primary sm" onClick={() => setConfirmAll(true)}><WandSparklesIcon size={14} /> Fix all automatically</button>}>
      {/* the numbers that matter: click one to see only those */}
      <div className="dp-tiles">
        {([
          ["all", TOTAL_NUMBERS - fixedCount, "Numbers saved twice or more", "#b45309", CopyIcon, `${TOTAL_EXTRA} extra copies`],
          ["agents", Math.round((TOTAL_NUMBERS - fixedCount) * 0.41), "Given to 2+ agents", "#dc2626", UsersIcon, "same customer, two callers"],
          ["called", Math.round((TOTAL_NUMBERS - fixedCount) * 0.27), "Already called twice", "#7c3aed", PhoneIcon, "wasted calls"],
          ["campaigns", Math.round((TOTAL_NUMBERS - fixedCount) * 0.59), "In 2+ campaigns", "#2563eb", LayersIcon, "came from different ads"],
        ] as const).map(([id, n, label, c, Icon, sub]) => (
          <button key={id} className={`dp-tile ${showOnly === id ? "on" : ""}`} style={{ ["--c" as string]: c }} onClick={() => setShowOnly(id)}>
            <span className="dp-ico"><Icon size={17} /></span>
            <span><b>{n.toLocaleString("en-IN")}</b><span className="dp-l">{label}</span><span className="dp-s">{sub}</span></span>
          </button>
        ))}
        <div className="dp-tile done" style={{ ["--c" as string]: "#16a34a" }}>
          <span className="dp-ico"><CheckCircle2Icon size={17} /></span>
          <span><b>{fixedCount}</b><span className="dp-l">Fixed today</span><span className="dp-s">extras removed, history kept</span></span>
        </div>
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
                  <div className="small muted row" style={{ gap: 6 }}>
                    {!isFixed && manyAgents(d) && <span className="badge t-red">{new Set(d.copies.map((c) => c.agent).filter((a) => a !== "—")).size} agents</span>}
                    {!isFixed && calledTwice(d) && <span className="badge t-violet">called {d.copies.reduce((a, c) => a + c.calls, 0)}×</span>}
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
        {shown.length === 0 && <div className="card muted small" style={{ textAlign: "center", padding: 30 }}>{allFixed ? "All clean! Every phone number is saved only once." : q ? <>No duplicates found for “{q}”.</> : "Nothing in this group."}</div>}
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
