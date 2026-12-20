"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Note, Steps } from "@/components/ui";
import { Chips, useToast } from "@/components/interactive";
import { CLIENTS } from "@/lib/data";
import { CheckIcon, UploadIcon } from "lucide-react";
import { Select } from "@/components/select";

const FILES: [string, string, string][] = [
  ["rec_9820014410_20261218_1042.mp3", "98xxxx4410 → Ravi Kulkarni", "green"], ["rec_9711228820_20261218_1101.mp3", "97xxxx8820 → Anita Rao", "green"],
  ["call_0812_priya.m4a", "No number in name → pick lead", "amber"], ["rec_9999999999.wav", "No matching lead → create new?", "red"], ["rec_8877117781_20261218.mp3", "88xxxx7781 → Mohit Gupta", "green"],
];

export default function ManualUpload() {
  const toast = useToast();
  const [client, setClient] = useState(CLIENTS[0].name);
  const [step, setStep] = useState(2);
  const [progress, setProgress] = useState(0);
  const start = () => {
    setStep(3); setProgress(0);
    let p = 0; const id = setInterval(() => { p += 20; setProgress(p); if (p >= 100) { clearInterval(id); setStep(4); toast({ title: `412 recordings uploaded for ${client}`, sub: "Transcription queued · ~6 min" }); } }, 500);
  };
  return (
    <Page title="Manual Upload — Super Admin" crumb="LeadPilot / Super Admin / Manual Upload">
      <div className="muted" style={{ marginTop: -6 }}>Upload old call recordings for a client (e.g. onboarding history from their previous dialer). Files are matched to leads by phone number.</div>
      <Steps items={["Choose client", "Upload files", "Match to leads", "Transcribe"]} done={step} />
      <div className="grid side-main">
        <div className="col">
          <Card title="1 · Client">
            <Select options={[...CLIENTS.map((c) => String(c.name))]} value={client} onChange={(v) => setClient(v)} />
            <div className="field mt12"><label>Assign recordings to agent</label><Select options={["Match from file name / metadata", "Priya Sharma"]} /></div>
            <div className="field mt12"><label>Language hint</label><Chips options={["Auto-detect", "Hindi", "Marathi", "English"]} value="Auto-detect" /></div>
            <div className="field mt12"><label>Bill minutes to</label><Chips options={["Client", "LeadPilot (free onboarding)"]} value="LeadPilot (free onboarding)" /></div>
          </Card>
          <Card title="2 · Files">
            <div className="dropzone"><div style={{ fontSize: 22 }}><UploadIcon size={14} /></div><b>old_dialer_export.zip</b><div className="xs muted">412 files · 1.8 GB · mp3, m4a, wav</div></div>
          </Card>
        </div>
        <div className="col">
          <Card title="3 · Matching" sub="412 files · 388 matched · 17 need a lead · 7 no match">
            <table className="tbl">
              <thead><tr><th>File</th><th>Match</th></tr></thead>
              <tbody>{FILES.map(([f, m, t]) => <tr key={f}><td className="mono xs">{f}</td><td><Badge tone={t as "green"}>{m}</Badge></td></tr>)}</tbody>
            </table>
            <div className="row mt12"><Chips options={["Skip unmatched", "Create new leads for unmatched"]} value="Skip unmatched" /></div>
          </Card>
          {step === 3 && <Card title="Uploading…"><div className="bar"><span style={{ width: `${progress}%` }} /></div><div className="xs muted mt8">{Math.round((progress / 100) * 412)} / 412 files</div></Card>}
          {step === 4 ? <Note tone="green"><CheckIcon size={14} /> Done. 388 recordings attached to leads in {client}. Transcripts will appear on each lead&apos;s timeline.</Note> : (
            <div className="row"><button className="btn" onClick={() => toast({ title: "Match report downloaded" })}>Download match report</button><button className="btn primary ml-auto" onClick={start} disabled={step === 3}>Upload &amp; transcribe 395 files</button></div>
          )}
          <Note tone="blue">Every manual upload is written to the audit log with the uploader&apos;s name and the client&apos;s consent reference.</Note>
        </div>
      </div>
    </Page>
  );
}
