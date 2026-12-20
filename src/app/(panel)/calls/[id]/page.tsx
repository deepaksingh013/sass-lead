"use client";

import { useState } from "react";
import { notFound, useParams } from "next/navigation";
import { Page } from "@/components/shell";
import { Avatar, Badge, Card, StatusBadge, Transcript } from "@/components/ui";
import { Player, useToast } from "@/components/interactive";
import { RAVI_TRANSCRIPT, RAVI_TRANSCRIPT_EN } from "@/lib/data";
import { CheckIcon, DownloadIcon, Link2Icon, MapPinIcon, PencilIcon, SearchIcon, StarIcon, XIcon } from "lucide-react";

const NATIVE = [
  { who: "agent" as const, name: "Priya", t: "0:00", text: "नमस्ते, मैं प्रिया बोल रही हूँ एक्मे रियल्टी से। आपने फेसबुक पर 2BHK के लिए एन्क्वायरी की थी?" },
  { who: "customer" as const, name: "Ravi", t: "0:07", text: "हाँ जी, अंधेरी ईस्ट में देख रहा हूँ।" },
  { who: "agent" as const, name: "Priya", t: "0:12", text: "बिल्कुल। आपका [[बजट]] लगभग कितना है?" },
  { who: "customer" as const, name: "Ravi", t: "0:16", text: "एक से {{सवा करोड़ तक}}।" },
  { who: "customer" as const, name: "Ravi", t: "0:30", text: "अच्छा। ((पार्किंग का क्या है?)) ब्रोशर व्हाट्सऐप कर दीजिए।" },
  { who: "customer" as const, name: "Ravi", t: "0:42", text: "हाँ, <<कल चलेगा>>।" },
];

export default function CallDetail() {
  const { id } = useParams<{ id: string }>();
  if (!/^c\d+$/.test(id)) notFound();
  const toast = useToast();
  const [view, setView] = useState("Original (Hinglish)");
  const [applied, setApplied] = useState<string[]>([]);
  const [comments, setComments] = useState([{ who: "Amit (TL)", text: "at 0:30 — good handling, next time answer parking before he asks", when: "2 min ago" }]);
  const [draft, setDraft] = useState("");
  const lines = view === "English" ? RAVI_TRANSCRIPT_EN : view === "हिंदी script" ? NATIVE : RAVI_TRANSCRIPT;
  const apply = (k: string, msg: string) => { setApplied([...applied, k]); toast({ title: msg }); };

  return (
    <Page title="Call Recording & Transcript" crumb="Acme Realty / Calls / Ravi Kulkarni · 18 Dec 4:12 PM">
      <Card>
        <div className="row nowrap">
          <Avatar name="Ravi Kulkarni" size="lg" />
          <div style={{ flex: 1 }}>
            <div className="row"><b style={{ fontSize: 17 }}>Ravi Kulkarni</b><StatusBadge id="interested" /></div>
            <div className="xs muted">Called by Priya Sharma on Airtel IQ · 18 Dec, 4:12 PM · 3:42 · recording saved 4:13 PM · transcript by Sarvam Saaras v4 in 41 sec</div>
          </div>
          <button className="btn sm"><DownloadIcon size={14} /> Download</button>
          <button className="btn sm" onClick={() => toast({ title: "30-sec clip link copied", sub: "0:16 – 0:46 · expires in 7 days" })}><Link2Icon size={14} /> Share 30-sec clip</button>
          <button className="btn sm" onClick={() => toast({ title: "Added to Training Library" })}><StarIcon size={14} /> Add to Training Library</button>
        </div>
        <div className="mt12"><Player speeds={["1x", "1.5x"]} extra={<button className="btn sm">Skip silence</button>} /></div>
        <div className="row xs mt8">
          <span><span className="blue">▮</span> Agent talk 48%</span><span><span className="green">▮</span> Customer talk 46%</span><span className="muted">Silence 6%</span>
          <span className="muted"><MapPinIcon size={14} /> Bookmarks: budget 0:16 · objection 0:30 · promise 0:42</span>
        </div>
      </Card>
      <div className="grid main-side">
        <Card title="Transcript" right={<><button className="btn sm"><SearchIcon size={14} /> Search in call</button><button className="btn sm" onClick={() => toast({ title: "Edit mode on", sub: "Click any line to fix a word. Changes are saved on the call." })}><PencilIcon size={14} /> Correct text</button></>}>
          <div className="tabs" style={{ marginBottom: 10 }}>
            {["Original (Hinglish)", "हिंदी script", "English", "Side by side"].map((v) => (
              <button key={v} className={`chip ${view === v ? "on" : ""}`} onClick={() => setView(v)}>{v}</button>
            ))}
          </div>
          {view === "Side by side" ? (
            <div className="grid g2">
              <div><div className="xs muted b" style={{ marginBottom: 6 }}>ORIGINAL (HINGLISH)</div><Transcript lines={RAVI_TRANSCRIPT} agentInitial="PS" custInitial="RK" /></div>
              <div><div className="xs muted b" style={{ marginBottom: 6 }}>ENGLISH</div><Transcript lines={RAVI_TRANSCRIPT_EN} agentInitial="PS" custInitial="RK" /></div>
            </div>
          ) : <Transcript lines={lines} agentInitial="PS" custInitial="RK" />}
          <div className="xs muted mt12">Click any line to play from that moment · speakers detected by Sarvam diarization · highlighted words = requirement, objection, promise · numbers like OTP / PAN are masked automatically</div>
        </Card>
        <div className="col">
          <Card title="Call notes">
            <p className="small">Ravi wants a 2BHK in Andheri East. Asked about parking and the brochure on WhatsApp. Agreed to a call tomorrow 4:30 PM to plan a site visit.</p>
            <div className="row mt12"><Badge tone="blue">Need: 2BHK east facing</Badge><Badge tone="blue">Location: Andheri East</Badge><Badge tone="amber">Objection: parking</Badge></div>
          </Card>
          <Card title="Next steps">
            {[["s", "Status →", "Interested", "Apply", "Status set to Interested"], ["f", "Follow-up →", "Tomorrow 4:30 PM", "Apply", "Follow-up set for tomorrow 4:30 PM"], ["w", "WhatsApp →", "Brochure + parking info", "Send", "Brochure + parking info sent"]].map(([k, l, v, b, m]) => (
              <div className="list-row" key={k}><span style={{ flex: 1 }}>{l} <b>{v}</b></span>{applied.includes(k) ? <Badge tone="green"><CheckIcon size={14} /> Done</Badge> : <button className="btn primary sm" onClick={() => apply(k, m)}>{b}</button>}</div>
            ))}
          </Card>
          <Card title="Call checklist">
            {["Introduced self & company", "Understood requirement", "Shared brochure", "Offered site visit", "Fixed next call time"].map((x) => <div key={x} className="small" style={{ padding: "3px 0" }}><CheckIcon size={14} /> {x}</div>)}
            <div className="small red" style={{ padding: "3px 0" }}><XIcon size={14} /> Confirmed WhatsApp number</div>
          </Card>
          <Card title="Comments" sub="team only">
            {comments.map((c, i) => (
              <div className="list-row" key={i} style={{ alignItems: "flex-start" }}><Avatar name="AV" size="sm" /><div><div className="small"><b>{c.who}</b> {c.text}</div><div className="xs muted">{c.when}</div></div></div>
            ))}
            <div className="row nowrap mt8">
              <input className="input" placeholder="Add a comment at 1:12…" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button className="btn primary sm" disabled={!draft.trim()} onClick={() => { setComments([...comments, { who: "You", text: `at 1:12 — ${draft}`, when: "just now" }]); setDraft(""); }}>Post</button>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
