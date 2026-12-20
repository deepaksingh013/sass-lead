"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Note, Steps } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { CheckIcon, PhoneIcon, PlayIcon } from "lucide-react";
import { Select } from "@/components/select";

const PROVIDERS = ["Airtel IQ", "Tata Smartflo", "Exotel", "MyOperator", "Knowlarity", "Ozonetel"];
const TEST = ["Call report received", "Matched to lead & agent", "Recording saved", "Sarvam transcript ready (38 sec)", "Transcript shown on the lead"];

export default function Connect() {
  const toast = useToast();
  const [prov, setProv] = useState("Airtel IQ");
  const [step, setStep] = useState(1);
  const [ext207, setExt207] = useState("");
  const [testDone, setTestDone] = useState(0);
  const runTest = () => {
    setStep(3); setTestDone(0);
    TEST.forEach((_, i) => setTimeout(() => setTestDone(i + 1), 500 * (i + 1)));
  };
  return (
    <Page title="Connect Calling Provider" crumb="Acme Realty / Setup / Calling / Connect">
      <div className="row"><Steps items={["Choose provider", "Connect account", "Match agents", "Test call + transcript"]} done={step} /><span className="muted small ml-auto">No change for agents — they keep calling the way they do today</span></div>
      <div className="grid g6">
        {PROVIDERS.map((p) => (
          <button key={p} className="card" onClick={() => setProv(p)} style={{ textAlign: "center", cursor: "pointer", borderColor: prov === p ? "#2b59ff" : undefined, borderWidth: prov === p ? 2 : 1 }}>
            <b>{p}</b><div className="xs muted">calls + recordings</div>{prov === p && <div className="small b blue mt8"><CheckIcon size={14} /> selected</div>}
          </button>
        ))}
      </div>
      <div className="grid main-side" style={{ gridTemplateColumns: "minmax(0,1fr) 340px" }}>
        <Card title={`${prov} — connect your account`}>
          <div className="col" style={{ gap: 12 }}>
            <div className="field"><label>API Client ID</label><input className="input" defaultValue={`${prov.toLowerCase().replace(/\s/g, "-")}-acme-4471`} /></div>
            <div className="field"><label>API Secret</label><input className="input" type="password" defaultValue="supersecretvalue" /></div>
            <div className="field"><label>How calls reach the CRM</label><div className="input"><b>{prov.split(" ")[0]} sends each call (recommended)</b> — on the lead within a minute · plus backup fetch every 5 min</div></div>
            <div className="field"><label>Call report link to give {prov.split(" ")[0]}</label>
              <div className="input row between">https://api.leadpilot.app/hooks/{prov.split(" ")[0].toLowerCase()}/acme/k9f2…
                <button className="link" onClick={() => { navigator.clipboard?.writeText("https://api.leadpilot.app/hooks/airtel/acme/k9f2"); toast({ title: "Link copied" }); }}>Copy</button></div>
            </div>
            <Note>Ask your {prov} manager to send reports for ALL calls (dialer, app, desk phones) and include the recording link and agent extension.</Note>
            <div className="row"><button className="btn"><PlayIcon size={14} /> 2-min setup video</button><button className="btn" onClick={() => toast({ title: "Our team will call you within 30 min" })}><PhoneIcon size={14} /> Do it for me</button>
              <button className="btn primary ml-auto" onClick={() => { if (step < 2) setStep(2); else runTest(); }}>{step < 2 ? "Save & continue →" : "Run test call →"}</button></div>
          </div>
        </Card>
        <div className="col">
          <Card title="Match agents">
            {[["ext 201", "Priya Sharma"], ["ext 202", "Karan Mehta"], ["+91 98xxx1120", "Sneha Iyer"], ["ext 205", "Fatima Khan"]].map(([e, n]) => <div className="kv" key={e}><span>{e}</span><span>{n}</span></div>)}
            <div className="kv"><span>ext 207</span>
              <Select options={["Arjun Das", "Rohit Nair", "Tanvi Rao"]} style={{ width: 150, padding: "4px 8px", background: ext207 ? "#fff" : "#fef3c7" }} value={ext207} onChange={(v) => setExt207(v)} placeholder="Select user" />
            </div>
            <div className="xs muted mt8">Auto-matched {ext207 ? 5 : 4} of 5 by phone number</div>
          </Card>
          <Card title="Test: one call end-to-end">
            {TEST.map((t, i) => <div key={t} className="small" style={{ padding: "4px 0", color: i < testDone || step < 3 ? undefined : "var(--faint)" }}>{i < testDone || step < 3 ? "✓" : "○"} {t}</div>)}
            {testDone === TEST.length && <div className="mt8"><Badge tone="green">Test passed · {prov} connected</Badge></div>}
          </Card>
          <Note tone="green">Switching provider later? Old calls, recordings and transcripts stay on the leads.</Note>
        </div>
      </div>
    </Page>
  );
}
