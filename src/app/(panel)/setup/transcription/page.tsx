import Link from "next/link";
import { Page } from "@/components/shell";
import { Bar, Card } from "@/components/ui";
import { ActionButton, ToggleRow } from "@/components/interactive";
import { SARVAM_LANGUAGES } from "@/lib/data";
import { Select } from "@/components/select";


export default function TranscriptionSettings() {
  return (
    <Page title="Transcription Settings" crumb="Acme Realty / Setup / Transcription">
      <div className="grid g3">
        <div className="col">
          <Card title="Speech-to-text engine">
            <div className="col" style={{ gap: 12 }}>
              <div className="field"><label>Engine</label><Select options={["Sarvam \u2014 Saaras v4 (recommended for Indian languages)", "Google Cloud Speech-to-Text"]} /></div>
              <div className="field"><label>API key used</label><div className="input"><b>Your own Sarvam key</b> ••••a91f ✓ <Link href="/setup/keys" className="link">Manage keys →</Link></div></div>
              <div className="field"><label>Backup engine (if Sarvam is slow or down)</label><Select options={["Google Cloud Speech-to-Text", "None \u2014 wait for Sarvam"]} /></div>
              <div className="field"><label>Language</label><Select options={["Auto-detect (Hindi, English, Marathi, Gujarati + 19 more)"]} /></div>
              <div className="field"><label>Main language of your team (helps short calls)</label><Select options={["Hindi + English", "Marathi + Hindi"]} /></div>
            </div>
          </Card>
          <Card title="Transcript output">
            <ToggleRow on>Original transcript (as spoken)</ToggleRow>
            <ToggleRow on>English translation for managers</ToggleRow>
            <ToggleRow on>Roman (Hinglish) view for agents</ToggleRow>
            <ToggleRow on>Separate Agent / Customer (speaker diarization)</ToggleRow>
            <ToggleRow>Keep filler words (umm, haan) — verbatim</ToggleRow>
          </Card>
        </div>
        <div className="col">
          <Card title="Which calls to transcribe">
            <div className="col" style={{ gap: 12 }}>
              <div className="field"><label>Minimum call length</label><Select options={["20 seconds (shorter = usually no answer)", "10 seconds", "30 seconds"]} /></div>
              <div className="field"><label>Call types</label><Select options={["Connected outgoing + incoming"]} /></div>
              <div className="field"><label>Recording sources</label><div className="input">Airtel IQ · Mobile app · Desk recorder · Upload</div></div>
              <div>
                <ToggleRow on>Skip calls on DND / opted-out numbers</ToggleRow>
                <ToggleRow>Transcribe old recordings (last 90 days) — 18,400 calls · ≈ 1,020 hrs</ToggleRow>
              </div>
            </div>
          </Card>
        </div>
        <div className="col">
          <Card title="Privacy">
            <ToggleRow on>Hide OTP / card / PAN / Aadhaar / bank numbers in text</ToggleRow>
            <ToggleRow>Beep out the same numbers in audio playback</ToggleRow>
            <ToggleRow on>Store audio &amp; text only in India</ToggleRow>
            <ToggleRow on>Delete transcript when recording is deleted</ToggleRow>
            <ToggleRow on>Never share our recordings with anyone else</ToggleRow>
            <div className="field mt8"><label>Keep recordings &amp; transcripts for</label><Select options={["180 days", "90 days", "1 year"]} /></div>
          </Card>
          <Card title="Usage this month">
            <div className="row between small"><span>Hours transcribed</span><b>2,240 / 3,000</b></div>
            <div className="mt8"><Bar pct={75} /></div>
            <div className="kv mt8"><span>Calls transcribed</span><span>48,120</span></div>
            <div className="kv"><span>Avg ready time</span><span>48 sec</span></div>
            <div className="kv"><span>Skipped (short / silent)</span><span>21,300</span></div>
            <div className="xs muted mt8">Alert at 80% of plan hours · add 500 hrs anytime</div>
          </Card>
          <div className="row">
            <ActionButton toast="Test recording sent to Sarvam" sub="Transcript ready in ~40 sec">Test with a recording</ActionButton>
            <ActionButton variant="primary" toast="Transcription settings saved">Save settings</ActionButton>
          </div>
        </div>
      </div>
      <Card title="Languages Sarvam can transcribe" sub="auto-detected per call · mixed speech like Hinglish handled in the same call">
        <div className="tabs">{SARVAM_LANGUAGES.map((l) => <span key={l} className="chip">{l}</span>)}</div>
      </Card>
    </Page>
  );
}
