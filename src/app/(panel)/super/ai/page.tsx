"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, HBars, Note, Stat } from "@/components/ui";
import { Chips, ToggleRow, useToast } from "@/components/interactive";
import { SARVAM_LANGUAGES } from "@/lib/data";

export default function AIEngine() {
  const toast = useToast();
  const [model, setModel] = useState<string | string[]>("saarika:v2.5");
  return (
    <Page title="Transcription Engine" crumb="LeadPilot / Super Admin / Transcription" actions={<button className="btn primary sm" onClick={() => toast({ title: "Engine settings saved", sub: "Applies to new jobs" })}>Save</button>}>
      <div className="grid g5">
        <Stat label="Minutes today" value="38,420" />
        <Stat label="Queue" value="142" hint="~2 min wait" hintTone="green" />
        <Stat label="Failed (24h)" value="0.4%" hint="auto-retried" />
        <Stat label="Languages used" value="14" />
        <Stat label="Shared-key clients" value="94" hint="32 use own key" />
      </div>
      <div className="grid g2">
        <Card title="Speech-to-text">
          <div className="field"><label>Default model</label><Chips options={["saarika:v2.5", "saaras:v2 (translate)", "saarika:flash"]} value={model} onChange={setModel} /></div>
          <div className="mt12">
            <ToggleRow on sub="Speaker 1 = agent, Speaker 2 = customer">Speaker diarization</ToggleRow>
            <ToggleRow on sub="Keep Hinglish as spoken + English translation">Code-mixed (Hinglish) output</ToggleRow>
            <ToggleRow on>Auto-detect language</ToggleRow>
            <ToggleRow on sub="Mask card / Aadhaar / OTP numbers in transcript">PII redaction</ToggleRow>
          </div>
        </Card>
        <Card title="Minutes by language (today)"><HBars rows={[["Hindi", 52], ["English (Indian)", 18], ["Marathi", 11], ["Gujarati", 7], ["Tamil", 5], ["Others", 7]]} /></Card>
        <Card title="Supported languages"><div className="row" style={{ gap: 6 }}>{SARVAM_LANGUAGES.map((l) => <Badge key={l} tone="violet">{l}</Badge>)}</div></Card>
      </div>
      <Note tone="blue">Shared key usage is rate-limited per client (default 2,000 min/hour). Clients on their own key use their own Sarvam limits.</Note>
    </Page>
  );
}
