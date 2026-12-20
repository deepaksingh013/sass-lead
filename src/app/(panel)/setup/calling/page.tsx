import Link from "next/link";
import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";
import { ActionButton, ToggleRow } from "@/components/interactive";
import { AGENTS } from "@/lib/data";
import { CheckIcon, UploadIcon, ZapIcon } from "lucide-react";
import { Select } from "@/components/select";

const ROWS = [
  ...AGENTS.filter((a) => a.name !== "Rohit Nair" && a.name !== "Fatima Khan").map((a) => [a.name, a.team, a.mode, a.device, a.health]),
  ["Tanvi Rao", "Neha J.", "Call Log Only", "Pixel 7", "No audio"],
  ["Front Desk L3", "Walk-in", "Desk Recorder", "Sync Agent · PC-RECEPTION", "100%"],
  ["Rohit Nair", "Vikram S.", "Mobile App + SIM", "Vivo Y56 · offline 2d", "Recorder off"],
];
const tone = (h: string) => (h === "100%" || h === "98%" ? "green" : h === "71%" ? "amber" : h === "No audio" ? "gray" : "red");

export default function CallingSettings() {
  return (
    <Page title="Calling Settings" crumb="Acme Realty / Setup / Calling">
      <div className="row"><Link href="/setup/calling/connect" className="btn"><ZapIcon size={14} /> Connect provider</Link><Link href="/uploads" className="btn"><UploadIcon size={14} /> Upload recordings</Link></div>
      <div className="grid main-side">
        <div className="col">
          <Card title="Calling mode per agent" sub="office on Airtel IQ, field on mobile app">
            <table className="tbl">
              <thead><tr><th>Agent</th><th>Team</th><th>Calling mode</th><th>Device / app</th><th>Recording health</th></tr></thead>
              <tbody>
                {ROWS.map(([n, t, m, d, h]) => (
                  <tr key={n}><td>{n}</td><td>{t}</td>
                    <td><Select options={[...["Airtel IQ sync", "Mobile App + SIM", "Call Log Only", "Desk Recorder", "Mobile phone — manual upload"].map((o) => String(o))]} style={{ padding: "4px 8px", width: 170 }} defaultValue={m} /></td>
                    <td>{d}</td><td><Badge tone={tone(h)}>{h}{h === "71%" && " ⚠"}</Badge></td></tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Virtual numbers">
            <table className="tbl">
              <thead><tr><th>Number</th><th>Used by</th><th>Minutes (Dec)</th></tr></thead>
              <tbody>{[["+91 80 4719 2201", "Team Amit V.", "6,420"], ["+91 80 4719 2202", "Team Neha J.", "5,180"], ["+91 22 6811 0450", "Incoming / IVR", "2,240"]].map(([a, b, c]) => <tr key={a}><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody>
            </table>
          </Card>
        </div>
        <div className="col">
          <Card title="Provider">
            <div className="kv"><span>Airtel IQ (your account)</span><span><Badge tone="green"><CheckIcon size={14} /> Connected</Badge></span></div>
            <div className="kv"><span>Last test call</span><span>Passed · today</span></div>
            <div className="row mt8"><Link href="/setup/calling/connect" className="btn sm">Change provider</Link><ActionButton size="sm" toast="Sync test passed" sub="Last call report 1 min ago">Test sync</ActionButton></div>
          </Card>
          <Card title="Recording">
            <ToggleRow on>Record all calls</ToggleRow>
            <ToggleRow on>Play &apos;this call may be recorded&apos; message</ToggleRow>
            <ToggleRow on>Transcribe with Sarvam (see Transcription Settings)</ToggleRow>
            <ToggleRow on>Only Admin, Manager, TL can listen; agents hear own calls</ToggleRow>
            <ToggleRow on>Agents can&apos;t download recordings</ToggleRow>
          </Card>
          <Card title="Calling hours & limits">
            <ToggleRow on>Calls allowed 9 AM – 9 PM only</ToggleRow>
            <ToggleRow on>Max 3 attempts per lead per day</ToggleRow>
            <ToggleRow on>Block DND numbers without consent</ToggleRow>
          </Card>
          <div className="row" style={{ justifyContent: "flex-end" }}><ActionButton variant="primary" toast="Calling settings saved">Save settings</ActionButton></div>
        </div>
      </div>
    </Page>
  );
}
