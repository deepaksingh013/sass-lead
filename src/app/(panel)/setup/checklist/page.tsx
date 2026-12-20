"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Note } from "@/components/ui";
import { useToast } from "@/components/interactive";

const ITEMS: [string, string, string, boolean][] = [
  ["Company profile & branches", "5 branches, 2 regions", "/branches", true],
  ["Invite team & set hierarchy", "42 users invited", "/users", true],
  ["Roles & permissions", "4 roles configured", "/setup/roles", true],
  ["Lead statuses", "8 statuses · Follow-up asks date", "/setup/statuses", true],
  ["Connect lead sources", "6 of 10 connected", "/setup/lead-sources", true],
  ["Call recording method", "Airtel IQ + Mobile App", "/setup/calling", true],
  ["Sarvam API key", "Company key verified", "/setup/keys", true],
  ["Transcription settings", "Hindi + Marathi + English", "/setup/transcription", false],
  ["Auto-assignment rules", "Not set", "/leads/rules", false],
  ["Automations (follow-up alerts)", "2 suggested", "/setup/automations", false],
  ["Connect your email domain", "sales@acmerealty.in", "/setup/email", true],
];

export default function Checklist() {
  const toast = useToast();
  const [done, setDone] = useState(ITEMS.map((i) => i[3]));
  const n = done.filter(Boolean).length;
  return (
    <Page title="Setup Checklist" crumb="Acme Realty / Setup / Checklist">
      <div className="hero card row" style={{ gap: 20 }}>
        <div className="ring" style={{ background: `conic-gradient(var(--primary) ${(n / ITEMS.length) * 360}deg, #e0e7ff 0)`, width: 84, height: 84 }}><div style={{ background: "#fff", borderRadius: "50%", width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center" }}>{Math.round((n / ITEMS.length) * 100)}%</div></div>
        <div><h2 style={{ margin: 0 }}>{n} of {ITEMS.length} steps done</h2><div className="muted">Finish setup so your team can start calling with recordings &amp; transcripts.</div></div>
      </div>
      <Card flush>
        {ITEMS.map(([t, s, href], i) => (
          <div key={t} className="list-row" style={{ padding: "12px 16px" }}>
            <button className={`btn xs ${done[i] ? "soft" : ""}`} style={{ width: 28, justifyContent: "center" }} onClick={() => { setDone(done.map((d, j) => (j === i ? !d : d))); if (!done[i]) toast({ title: `✓ ${t}` }); }}>{done[i] ? "✓" : i + 1}</button>
            <div style={{ flex: 1 }}><b style={{ textDecoration: done[i] ? "line-through" : undefined, color: done[i] ? "var(--muted)" : undefined }}>{t}</b><div className="xs muted">{s}</div></div>
            {done[i] ? <Badge tone="green">Done</Badge> : <Link className="btn sm primary" href={href}>Set up →</Link>}
          </div>
        ))}
      </Card>
      <Note tone="blue">Need help? Your onboarding manager can do a 30-min setup call — <span className="link">Book a slot</span></Note>
    </Page>
  );
}
