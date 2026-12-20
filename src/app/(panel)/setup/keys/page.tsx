"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Bar, Card, KV } from "@/components/ui";
import { ToggleRow, useToast } from "@/components/interactive";
import { EyeIcon, KeyRoundIcon, PlusIcon } from "lucide-react";
import { Select } from "@/components/select";

interface Key { label: string; def?: boolean; use: string; branch: string; key: string; status: "Active" | "Invalid"; last: string; month: string }

export default function Keys() {
  const toast = useToast();
  const [keys, setKeys] = useState<Key[]>([
    { label: "Acme main", def: true, use: "Sarvam · Speech-to-text", branch: "All branches", key: "sk_••••••••a91f", status: "Active", last: "1 min ago", month: "2,140 hrs" },
    { label: "Bengaluru office", use: "Sarvam · Speech-to-text", branch: "Bengaluru – Whitefield", key: "sk_••••••••7c20", status: "Active", last: "3 min ago", month: "310 hrs" },
    { label: "Old key", use: "Sarvam · Speech-to-text", branch: "Mumbai – Andheri", key: "sk_••••••••02bd", status: "Invalid", last: "02 Dec", month: "—" },
  ]);
  const [label, setLabel] = useState("Pune office");
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [fallback, setFallback] = useState(0);

  const verify = () => {
    if (secret.length < 8) return toast({ title: "Enter a valid Sarvam key (at least 8 characters)" });
    setVerifying(true);
    setTimeout(() => {
      setKeys([...keys, { label, use: "Sarvam · Speech-to-text", branch: "All branches", key: `sk_••••••••${secret.slice(-4)}`, status: "Active", last: "just now", month: "0 hrs" }]);
      setVerifying(false); setSecret("");
      toast({ title: "Key verified with a 5-second sample & saved", sub: "Stored encrypted · only last 4 characters shown" });
    }, 1200);
  };

  return (
    <Page title="Sarvam Keys" crumb="Acme Realty / Setup / Sarvam Keys">
      <div className="hero row nowrap" style={{ gap: 18 }}>
        <span style={{ display: "inline-flex" }}><KeyRoundIcon size={36} /></span>
        <div><h2 style={{ fontSize: 20 }}>Transcription runs on YOUR Sarvam account</h2><p className="small mt8" style={{ opacity: 0.9 }}>Add your own Sarvam API key. Every call recording of your company is sent to Sarvam with your key, so usage stays on your own Sarvam account — LeadPilot never uses its own key for your calls unless you allow it.</p></div>
      </div>
      <div className="grid main-side" style={{ gridTemplateColumns: "minmax(0,1fr) 350px" }}>
        <div className="col">
          <Card title="Your API keys" right={<a href="#add" className="link small"><PlusIcon size={14} /> Add key</a>}>
            <table className="tbl">
              <thead><tr><th>Label</th><th>Provider · use</th><th>Branch</th><th>Key</th><th>Status</th><th>Last used</th><th>This month</th><th /></tr></thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.label}>
                    <td className="b">{k.label}{k.def && <div><Badge tone="blue">Default</Badge></div>}</td><td>{k.use}</td><td>{k.branch}</td><td className="mono">{k.key}</td>
                    <td><Badge tone={k.status === "Active" ? "green" : "red"}>{k.status}{k.status === "Active" && " ✓"}</Badge></td><td>{k.last}</td><td>{k.month}</td>
                    <td>{k.status === "Invalid" ? <button className="btn sm" onClick={() => setKeys(keys.filter((x) => x !== k))}>Remove</button> : <button className="btn sm" onClick={() => toast({ title: `Rotate ${k.label}`, sub: "Paste the new key below — the old one keeps working until the new one is verified" })}>Rotate</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Add Sarvam API key">
            <div id="add" className="grid g3">
              <div className="field"><label>Label</label><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} /></div>
              <div className="field"><label>Use for</label><Select options={["Speech-to-text (Sarvam)"]} /></div>
              <div className="field"><label>Branch</label><Select options={["All branches", "Pune \u2013 Baner"]} /></div>
            </div>
            <div className="field mt12"><label>Sarvam API subscription key</label>
              <div className="row nowrap"><input className="input" type={show ? "text" : "password"} placeholder="Paste key from Sarvam dashboard" value={secret} onChange={(e) => setSecret(e.target.value)} /><button className="btn" onClick={() => setShow(!show)}><EyeIcon size={14} /></button></div>
            </div>
            <div className="grid g2 mt12">
              <div className="field"><label>Where to get it</label><div className="input">Sarvam dashboard → API keys → copy key</div></div>
            </div>
            <div className="row mt12"><span className="xs muted">We test the key with a 5-second sample before saving. Stored encrypted; only last 4 characters shown.</span><button className="btn primary ml-auto" disabled={verifying} onClick={verify}>{verifying ? "Verifying…" : "Verify & save"}</button></div>
          </Card>
        </div>
        <div className="col">
          <Card title="If your key stops working">
            {[["Pause & alert me (recommended)", "Recordings keep saving; transcripts wait until key is fixed, then catch up"], ["Use backup engine (Google STT)", "With your own Google key"], ["Use LeadPilot's key", "Billed by LeadPilot per hour · off by default"]].map(([t, s], i) => (
              <button key={t} className="card" onClick={() => setFallback(i)} style={{ padding: 12, marginBottom: 8, width: "100%", textAlign: "left", cursor: "pointer", borderColor: fallback === i ? "#2b59ff" : undefined }}>
                <b className="small">{t}</b><div className="xs muted">{s}</div>
              </button>
            ))}
          </Card>
          <Card title="This month on your key">
            <KV rows={[["Calls transcribed", "48,120"], ["Audio hours", "2,450"], ["Branches using this key", "4 of 5"]]} />
            <div className="mt8"><Bar pct={71} /></div>
            <div className="xs muted mt8">71% of monthly hours used</div>
          </Card>
          <Card title="Key status checks">
            <ToggleRow on>Alert admin on invalid key / quota over</ToggleRow>
            <ToggleRow on>Email when 80% of hours used</ToggleRow>
            <ToggleRow on>Daily key health check</ToggleRow>
          </Card>
        </div>
      </div>
    </Page>
  );
}
