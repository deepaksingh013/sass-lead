"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Note } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { PICK_USERS } from "@/lib/data";
import { CheckIcon } from "lucide-react";

type Person = { name: string; pending: number; leave?: boolean };

const SPLIT: [string, number][] = [["New", 0.2], ["Call Back", 0.15], ["Interested", 0.25], ["Not Connected", 0.3], ["Holding", 0.1]];

function splitCounts(total: number): [string, number][] {
  const rows = SPLIT.map(([s, p]) => [s, Math.floor(total * p)] as [string, number]);
  rows[0][1] += total - rows.reduce((a, r) => a + r[1], 0);
  return rows;
}

function PersonCard({ p, selected, disabled, note, onClick }: { p: Person; selected: boolean; disabled?: boolean; note?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="card"
      style={{
        display: "flex", alignItems: "center", gap: 10, textAlign: "left", cursor: disabled ? "not-allowed" : "pointer", padding: 12,
        opacity: disabled ? 0.45 : 1, borderWidth: 2, borderColor: selected ? "var(--primary)" : "var(--line)", background: selected ? "#eef2ff" : "#fff",
      }}
    >
      <Avatar name={p.name} size="sm" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b className="small">{p.name}</b>
        <div className="xs muted">{note ?? `${p.pending} leads`}</div>
      </div>
      {selected && <span style={{ color: "var(--primary)", fontWeight: 700 }}><CheckIcon size={14} /></span>}
    </button>
  );
}

export default function LeadTransfer() {
  const toast = useToast();
  const [people, setPeople] = useState<Person[]>(PICK_USERS);
  const [from, setFrom] = useState<string | null>(null);
  const [which, setWhich] = useState<string[]>([]); // empty = all
  const [to, setTo] = useState<string | null>(null);

  const source = people.find((p) => p.name === from);
  const counts = source ? splitCounts(source.pending) : [];
  const count = source ? (which.length ? counts.filter(([s]) => which.includes(s)).reduce((a, [, n]) => a + n, 0) : source.pending) : 0;
  const ready = !!source && count > 0 && !!to;

  const pickFrom = (name: string) => { setFrom(name); setWhich([]); setTo((t) => (t === name ? null : t)); };
  const toggleTo = (name: string) => setTo(to === name ? null : name);
  const toggleWhich = (s: string) => setWhich(which.includes(s) ? which.filter((x) => x !== s) : [...which, s]);

  const transfer = () => {
    if (!source) return;
    const before = people;
    setPeople(people.map((p) => (p.name === source.name ? { ...p, pending: p.pending - count } : p.name === to ? { ...p, pending: p.pending + count } : p)));
    toast({
      title: `${count} leads moved from ${source.name.split(" ")[0]} to ${to!.split(" ")[0]}`,
      sub: "Calls, recordings, notes and follow-ups moved with them",
      actions: [{ label: "Undo", light: true, onClick: () => setPeople(before) }],
    });
    setFrom(null); setWhich([]); setTo(null);
  };

  const step = (n: number, title: string, done: boolean, active: boolean) => (
    <div className="row" style={{ gap: 10, marginBottom: 12 }}>
      <span style={{ width: 28, height: 28, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, background: done ? "var(--green)" : active ? "var(--primary)" : "var(--line)", color: done || active ? "#fff" : "var(--muted)" }}>{done ? "✓" : n}</span>
      <b style={{ fontSize: 16 }}>{title}</b>
    </div>
  );

  return (
    <Page title="Lead Transfer" crumb="Acme Realty / Leads / Transfer">
      <div className="muted" style={{ marginTop: -6 }}>Move leads from one person to another in 3 easy steps.</div>

      {/* 1. From */}
      <div className="card">
        {step(1, "Whose leads do you want to move?", !!source, !source)}
        <div className="grid g4" style={{ gap: 10 }}>
          {people.map((p) => <PersonCard key={p.name} p={p} selected={from === p.name} note={p.leave ? `On leave · ${p.pending} leads` : undefined} onClick={() => pickFrom(p.name)} />)}
        </div>
      </div>

      {/* 2. Which leads */}
      <div className="card" style={{ opacity: source ? 1 : 0.5, pointerEvents: source ? "auto" : "none" }}>
        {step(2, "Which leads?", !!source, !!source)}
        {source ? (
          <div className="row" style={{ gap: 8 }}>
            <button className={`chip ${which.length === 0 ? "on" : ""}`} style={{ padding: "8px 14px" }} onClick={() => setWhich([])}>All leads · {source.pending}</button>
            <span className="muted small">or only:</span>
            {counts.map(([s, n]) => <button key={s} className={`chip ${which.includes(s) ? "on" : ""}`} style={{ padding: "8px 14px" }} onClick={() => toggleWhich(s)}>{s} · {n}</button>)}
          </div>
        ) : <div className="small muted">Pick a person first.</div>}
      </div>

      {/* 3. To */}
      <div className="card" style={{ opacity: source ? 1 : 0.5, pointerEvents: source ? "auto" : "none" }}>
        {step(3, "Give them to", !!to, !!source && !to)}
        <div className="xs muted" style={{ marginTop: -6, marginBottom: 10 }}>Pick the person who should get these leads.</div>
        <div className="grid g4" style={{ gap: 10 }}>
          {people.filter((p) => p.name !== from).map((p) => (
            <PersonCard key={p.name} p={p} selected={to === p.name} disabled={p.leave} note={p.leave ? "On leave" : undefined} onClick={() => toggleTo(p.name)} />
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="card row" style={{ gap: 16, borderWidth: 2, borderColor: ready ? "var(--primary)" : "var(--line)", background: ready ? "#eef2ff" : "#fff", position: "sticky", bottom: 12 }}>
        <div style={{ flex: 1, fontSize: 16 }}>
          {ready ? (
            <>Move <b>{count} leads</b> from <b>{source!.name}</b> to <b>{to}</b></>
          ) : <span className="muted">Choose the steps above, then click Transfer.</span>}
        </div>
        <button className="btn primary" style={{ padding: "10px 22px", fontSize: 15 }} disabled={!ready} onClick={transfer}>Transfer leads →</button>
      </div>

      <Note tone="green">Nothing is lost. Calls, recordings, notes, WhatsApp chats and follow-ups move with each lead. You can <b>Undo</b> right after.</Note>
    </Page>
  );
}
