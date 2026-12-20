"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Stat } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { PlusIcon } from "lucide-react";
import { Select } from "@/components/select";

type A = { when: string; then: string; runs: number; on: boolean };
const AUTOS: A[] = [
  { when: "New lead arrives", then: "Assign by rules → WhatsApp brochure template", runs: 312, on: true },
  { when: "Lead not called in 30 min", then: "Alert Team Leader", runs: 9, on: true },
  { when: "Lead not called in 60 min", then: "Re-assign to next available agent", runs: 4, on: true },
  { when: "Follow-up overdue 48 hrs", then: "Re-assign to least-pending agent", runs: 5, on: true },
  { when: "Status → Site Visit Fixed", then: "WhatsApp confirmation + reminder 1 day before", runs: 18, on: true },
  { when: "Not connected 3 times", then: "Send ‘Missed your call’ WhatsApp", runs: 142, on: true },
  { when: "Transcript mentions ‘don't call’", then: "Mark DND + notify TL", runs: 2, on: false },
];

export default function Automations() {
  const toast = useToast();
  const [list, setList] = useState(AUTOS);
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("Status changes to Interested");
  const [then, setThen] = useState("Send WhatsApp template");
  return (
    <Page title="Automations" crumb="Acme Realty / Setup / Automations" actions={<button className="btn primary sm" onClick={() => setOpen(true)}><PlusIcon size={14} /> New automation</button>}>
      <div className="grid g4">
        <Stat label="Active" value={list.filter((a) => a.on).length} />
        <Stat label="Runs today" value={list.reduce((a, b) => a + b.runs, 0)} />
        <Stat label="WhatsApp sent by automations" value="472" />
        <Stat label="Hours saved (est.)" value="38 / week" hintTone="green" hint="vs manual" />
      </div>
      <Card flush>
        <table className="tbl">
          <thead><tr><th>When</th><th>Then</th><th>Runs today</th><th>On</th></tr></thead>
          <tbody>{list.map((a, i) => (
            <tr key={a.when}><td><Badge tone="blue">WHEN</Badge> <b>{a.when}</b></td><td><Badge tone="violet">THEN</Badge> {a.then}</td><td>{a.runs}</td>
              <td><Toggle on={a.on} onChange={(v) => { setList(list.map((x, j) => (j === i ? { ...x, on: v } : x))); toast({ title: `Automation ${v ? "on" : "off"}`, sub: a.when }); }} /></td></tr>
          ))}</tbody>
        </table>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="New automation" footer={<><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={() => { setList([...list, { when, then, runs: 0, on: true }]); setOpen(false); toast({ title: "Automation created", sub: `${when} → ${then}` }); }}>Create</button></>}>
        <div className="flow" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
          <div className="field"><label>When</label><Select options={["Status changes to Interested", "New lead arrives", "Follow-up overdue 24 hrs", "Call longer than 3 min", "Transcript mentions keyword"]} value={when} onChange={(v) => setWhen(v)} /></div>
          <div className="field"><label>Only if</label><Select options={["Any platform", "Platform = Facebook", "Platform = Instagram", "Branch = Mumbai"]} /></div>
          <div className="field"><label>Then</label><Select options={["Send WhatsApp template", "Alert Team Leader", "Re-assign lead", "Create follow-up task", "Change status"]} value={then} onChange={(v) => setThen(v)} /></div>
          <div className="field"><label>Delay</label><Select options={["Immediately", "After 15 min", "After 1 day"]} /></div>
        </div>
      </Modal>
    </Page>
  );
}
