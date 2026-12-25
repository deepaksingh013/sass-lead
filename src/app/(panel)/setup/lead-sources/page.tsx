"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, HBars, Note, Stat } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { FieldMapper, SKIP, auto } from "@/components/field-mapper";
import { saveMetaMap, useLeadCols } from "@/lib/lead-fields";
import { useMetaApp } from "@/lib/meta-app";
import { AlertCircleIcon, CheckIcon, FlagIcon, InfinityIcon, RefreshCwIcon, Settings2Icon } from "lucide-react";

const META = "#0866ff";

type Form = { name: string; page: string; on: ("fb" | "ig")[]; today: number; active: boolean };
const FORMS: Form[] = [
  { name: "2BHK Andheri – Dec Offer", page: "Acme Realty", on: ["fb", "ig"], today: 142, active: true },
  { name: "Site Visit Booking Form", page: "Acme Realty", on: ["fb"], today: 61, active: true },
  { name: "Skyline Heights – Price Sheet", page: "Skyline Heights by Acme", on: ["ig"], today: 88, active: true },
  { name: "Skyline – NRI Enquiry", page: "Skyline Heights by Acme", on: ["fb"], today: 21, active: true },
  { name: "Diwali Campaign 2026", page: "Acme Realty", on: ["fb", "ig"], today: 0, active: false },
];

/** Questions each instant form asks (as Meta sends them), with a sample answer. */
type Q = { col: string; sample?: string };
const BASE: Q[] = [{ col: "full_name", sample: "Ravi Kulkarni" }, { col: "phone_number", sample: "+91 98xxxx4410" }];
const QUESTIONS: Record<string, Q[]> = {
  "2BHK Andheri – Dec Offer": [...BASE, { col: "email", sample: "ravi.k@gmail.com" }, { col: "what_is_your_budget?", sample: "₹80L – ₹1 Cr" }, { col: "preferred_location?", sample: "Andheri East" }, { col: "when_do_you_plan_to_buy?", sample: "Within 3 months" }],
  "Site Visit Booking Form": [...BASE, { col: "preferred_visit_date", sample: "2026-12-27" }, { col: "property_type", sample: "2 BHK" }, { col: "city", sample: "Mumbai" }],
  "Skyline Heights – Price Sheet": [...BASE, { col: "email", sample: "anita.rao@yahoo.in" }, { col: "zip_code", sample: "400053" }, { col: "budget", sample: "₹1.2 Cr" }],
  "Skyline – NRI Enquiry": [...BASE, { col: "email", sample: "nikhil.b@outlook.com" }, { col: "country_of_residence", sample: "UAE" }, { col: "property_type", sample: "3 BHK" }, { col: "best_time_to_call", sample: "Evening IST" }],
  "Diwali Campaign 2026": [...BASE, { col: "state", sample: "Maharashtra" }, { col: "what_is_your_budget?", sample: "₹60L" }],
};

const SPEED: [string, "fb" | "ig", string, string, string, boolean][] = [
  ["Ravi Kulkarni", "fb", "10:42:01", "10:42:03", "10:45:40", true], ["Anita Rao", "ig", "10:42:01", "10:42:04", "10:47:12", true],
  ["Nikhil Bose", "ig", "10:38:15", "10:38:18", "10:51:02", true], ["Lata Menon", "fb", "10:20:44", "10:20:46", "—", false], ["Mohit Gupta", "ig", "10:12:09", "10:12:11", "10:14:30", true],
];

const Icon = ({ p }: { p: "fb" | "ig" }) => (
  <span className="avatar sm" style={{ width: 20, height: 20, fontSize: 10, color: "#fff", background: p === "fb" ? META : "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)" }}>{p === "fb" ? "f" : "◎"}</span>
);

export default function LeadSources() {
  const toast = useToast();
  const [forms, setForms] = useState(FORMS);
  const lf = useLeadCols();
  const app = useMetaApp();
  const [mapping, setMapping] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  // saved mapping for a form, or the automatic guess when it was never mapped
  const mapOf = (form: string) => Object.fromEntries((QUESTIONS[form] ?? []).map((q) => [q.col, lf.metaMaps[form]?.[q.col] ?? auto(q.col, lf.custom)]));
  const known = new Set(["name", "mobile", "email", "pincode", "state", "campaign", ...lf.custom.map((f) => f.id)]);
  const mappedCount = (form: string) => Object.values(mapOf(form)).filter((v) => v !== SKIP && known.has(v)).length;
  const openMap = (form: string) => { setDraft(mapOf(form)); setMapping(form); };
  return (
    <Page title="Meta Lead Ads" crumb="Acme Realty / Setup / Lead Sources"
      actions={<Link className="btn primary sm" href="/import?source=facebook"><InfinityIcon size={14} /> Manage Meta sync</Link>}>
      {app === null && <div className="wa-need"><b>Add your Meta app</b> <span>so leads come through your own account.</span><Link href="/setup/meta-app" className="btn sm ml-auto">Add Meta app</Link></div>}
      <div className="card row" style={{ gap: 14 }}>
        <span className="avatar lg" style={{ background: META, color: "#fff", fontSize: 20 }}><InfinityIcon size={14} /></span>
        <div style={{ flex: 1 }}>
          <div className="row" style={{ gap: 8 }}><b style={{ fontSize: 16 }}>Meta (Facebook &amp; Instagram)</b>{app === null ? <Badge tone="amber">Meta app not added</Badge> : <Badge tone="green">● Live</Badge>}</div>
          <div className="small muted">Business portfolio: Acme Realty Group · 2 Pages · 2 Instagram accounts · connected by Rahul Kapoor · token renews automatically</div>
        </div>
        <button className="btn sm" onClick={() => toast({ title: "Sync complete", sub: "No missed leads in the last 24 hours" })}><RefreshCwIcon size={14} /> Sync now</button>
        <button className="btn sm" onClick={() => toast({ title: "Test lead sent from Meta", sub: "It will appear on Leads in a few seconds" })}><FlagIcon size={14} /> Send test lead</button>
      </div>

      <div className="grid g5">
        <Stat label="Meta leads today" value={forms.reduce((a, f) => a + (f.active ? f.today : 0), 0)} hint="100% auto-captured" hintTone="green" />
        <Stat label="Lead → assigned" value="8 sec" hint="auto rules" hintTone="green" />
        <Stat label="Lead → first call" value="4m 12s" hint="target under 5 min" hintTone="green" />
        <Stat label="Not called in 30 min" value="9" hint="TLs alerted" hintTone="red" variant="warn" />
        <Stat label="Meta leads this week" value="1,942" hint="Facebook + Instagram" />
      </div>

      <Note tone="blue">Every form asks different questions. Click <b>Fields</b> on a form to choose where each answer is saved: Name, Mobile, or one of your own <Link href="/setup/fields" className="link">Customer Fields</Link>. Unmapped answers go into the lead&apos;s note.</Note>

      <div className="grid g2">
        <Card title="Instant forms syncing" sub="Turn a form off to stop pulling its leads" flush>
          <table className="tbl">
            <thead><tr><th>Form</th><th>Runs on</th><th>Fields</th><th>Today</th><th>Sync</th></tr></thead>
            <tbody>{forms.map((f, i) => (
              <tr key={f.name} style={{ opacity: f.active ? 1 : 0.55 }}>
                <td><b>{f.name}</b><div className="sub">{f.page}</div></td>
                <td><div className="row nowrap" style={{ gap: 4 }}>{f.on.map((o) => <Icon key={o} p={o} />)}</div></td>
                <td>{(() => {
                  const n = mappedCount(f.name), all = QUESTIONS[f.name]?.length ?? 0;
                  return (
                    <button className={`mf-pill ${n === all ? "ok" : "warn"}`} title="Choose which field each form question is saved into" onClick={() => openMap(f.name)}>
                      {n === all ? <CheckIcon size={12} /> : <AlertCircleIcon size={12} />} {n}/{all} mapped
                    </button>
                  );
                })()}</td>
                <td>{f.active ? f.today : "—"}</td>
                <td><Toggle on={f.active} onChange={(v) => { setForms(forms.map((x, j) => (j === i ? { ...x, active: v } : x))); toast({ title: `${f.name} ${v ? "syncing" : "paused"}` }); }} /></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
        <div className="col">
          <Card title="Speed-to-lead · live">
            {SPEED.map(([n, p, r, a, f, ok]) => (
              <div key={n} className="list-row">
                <Icon p={p} />
                <div style={{ flex: 1 }}><b>{n}</b><div className="xs muted">Received {r} → assigned {a} → first call {f}</div></div>
                <Badge tone={ok ? "green" : "red"}>{ok ? "Called" : "42 min"}</Badge>
              </div>
            ))}
            <div className="mt8"><Note>Not called in 30 min → Team Leader notified. 60 min → re-assigned to the next available agent.</Note></div>
          </Card>
          <Card title="Leads by platform (today)">
            <HBars rows={[["Facebook", 58], ["Instagram", 42]]} color={META} />
          </Card>
        </div>
      </div>
      <Modal open={!!mapping} onClose={() => setMapping(null)} size="lg" title={<span className="row" style={{ gap: 8 }}><InfinityIcon size={16} color={META} /> Map form fields</span>}
        sub={<>Form: <b>{mapping}</b>. New leads from this form fill the fields you pick.</>}
        footer={<>
          <Link className="btn sm ghost" href="/setup/fields"><Settings2Icon size={14} /> Manage customer fields</Link>
          <button className="btn ml-auto" onClick={() => setMapping(null)}>Cancel</button>
          <button className="btn primary" onClick={() => { if (mapping) { saveMetaMap(mapping, draft); toast({ title: "Mapping saved", sub: `New leads from “${mapping}” will fill these fields` }); } setMapping(null); }}><CheckIcon size={15} /> Save mapping</button>
        </>}>
        {mapping && <FieldMapper key={mapping} rows={QUESTIONS[mapping] ?? []} sourceLabel="Form question" value={draft} onChange={setDraft} />}
      </Modal>
    </Page>
  );
}
