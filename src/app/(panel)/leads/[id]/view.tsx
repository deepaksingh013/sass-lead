"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Badge, Bar, Card, KV, Note } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { CalendarIcon, ChevronDownIcon, MailIcon, PhoneIcon, PlayIcon } from "lucide-react";
import { WhatsAppModal } from "@/components/whatsapp-chat";
import { WhatsAppIcon } from "@/components/icons";
import { locationOf, useLeadCols } from "@/lib/lead-fields";

const STAT_OPTS = ["Ringing", "Call Back", "Interested", "Site Visit Fixed", "Not Reachable", "Not Interested", "Booked"];

export default function LeadDetail({ id, name }: { id: string; name: string }) {
  const toast = useToast();
  const place = locationOf(useLeadCols(), id);
  const [status, setStatus] = useState("Interested");
  const [remarks, setRemarks] = useState("Wants brochure, east facing, call after office");
  const [timeline, setTimeline] = useState([
    { ico: "WA", tone: "green" as const, title: <><b>WhatsApp from Ravi:</b> &quot;Brochure mila, thanks 👍 Parking ka kya hai?&quot;</>, sub: "Today 4:31 PM · read by Priya" },
    { ico: "WA", tone: "green" as const, title: <><b>Brochure sent</b> (template brochure_share) ✓✓ read 4:17 PM</>, sub: "Automation · Today 4:14 PM" },
    { ico: "📞", tone: "blue" as const, title: <><b>Status → Interested</b> · Call 3:42 via Airtel IQ · <Link href="/calls/c1" className="link"><PlayIcon size={14} /> Play · 📝 Transcript</Link></>, sub: "Priya Sharma · Today 12:10 PM · wants 2BHK Andheri E, call tomorrow 4:30" },
    { ico: "📞", tone: "amber" as const, title: <><b>Status → Call Back</b> · &apos;In meeting&apos;</>, sub: "Priya Sharma · Today 11:02 AM" },
    { ico: "⇄", tone: "gray" as const, title: <><b>Assigned to Priya Sharma</b> · auto rule Facebook → Team Amit</>, sub: "10:43 AM · 2 sec after capture" },
    { ico: "⇪", tone: "gray" as const, title: <><b>Lead created</b> from Facebook Lead Ads · consent checkbox ✓</>, sub: "17 Dec 10:42 AM" },
  ]);
  const [sent, setSent] = useState<string[]>([]);
  const [visit, setVisit] = useState(false);
  const [wa, setWa] = useState(false);

  const save = () => {
    setTimeline([{ ico: "✎", tone: "blue", title: <><b>Status → {status}</b> · &quot;{remarks}&quot;</>, sub: "You · just now" }, ...timeline]);
    toast({ title: "Update saved", sub: `Status → ${status} · follow-up Tomorrow 4:30 PM` });
  };

  return (
    <Page title={name} crumb={`Acme Realty / Leads / ${name}`}>
      <div className="three-col grid" style={{ gridTemplateColumns: "330px minmax(0,1fr) 300px" }}>
        <div className="col">
          <Card>
            <div className="row nowrap"><Avatar name={name} size="lg" /><div><b style={{ fontSize: 17 }}>{name} 🔥</b><div className="xs muted">Lead #LP-48211 · Hindi / English</div></div></div>
            <div className="row mt12">
              <button className="btn green sm" onClick={() => setWa(true)}><WhatsAppIcon size={14} color="#fff" /> WhatsApp</button>
              <Link href="/email?to=ravi-kulkarni" className="btn sm"><MailIcon size={14} /> Email</Link>
              <button className="btn sm" onClick={() => setVisit(true)}><CalendarIcon size={14} /> Visit</button>
            </div>
            <div className="row between mt12"><b className="small">Lead score 86 / 100</b><Badge tone="green">Hot</Badge></div>
            <div className="mt8"><Bar pct={86} color="#16a34a" /></div>
            <div className="xs muted mt8">↑ Asked for site visit · ↑ requirement matches project · ↑ replied on WhatsApp in 17 min · ↓ comparing 1 other project</div>
          </Card>
          <Card>
            <KV rows={[["Mobile", <span key="m">+91 98xxxx4410 <Badge tone="green">Consent ✓</Badge></span>], ["Pincode", place.pincode || "—"], ["State", place.state || "—"], ["Source", "Facebook · Dec 2BHK Andheri"], ["Need", "2BHK, east facing, parking"], ["Project", "Skyline Heights"], ["Stage", <Badge key="s" tone="green">{status}</Badge>], ["Owner", "Priya Sharma (since 17 Dec)"], ["Team Leader", "Amit Verma"]]} />
            <div className="mt12"><Note>Possible duplicate: Ravi K. (Instagram, 02 Nov, Arjun) — <Link href="/duplicates" className="b">Merge</Link></Note></div>
          </Card>
        </div>

        <div className="col">
          <Card title="Update Call">
            <div className="tabs">{STAT_OPTS.map((s) => <button key={s} className={`chip ${status === s ? "on" : ""}`} onClick={() => setStatus(s)}>{s}</button>)}</div>
            <div className="grid g2 mt12">
              <div className="field"><label>Next follow-up</label><input className="input" defaultValue="Tomorrow, 18 Dec · 4:30 PM" /></div>
              <div className="field"><label>Remarks * (type or 🎤 speak)</label><textarea className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
            </div>
            <div className="row mt8"><span className="xs muted">Only quick-picks shown that match this status</span><button className="btn primary ml-auto" onClick={save}>Save Update</button></div>
          </Card>
          <Card title="Activity Timeline" sub="calls, WhatsApp, visits, changes — in one place" right={<button className="link small">Filter <ChevronDownIcon size={14} /></button>}>
            {timeline.map((t, i) => (
              <div className="list-row" key={i} style={{ alignItems: "flex-start" }}>
                <span className={`badge t-${t.tone}`} style={{ minWidth: 34, justifyContent: "center" }}>{t.ico}</span>
                <div><div className="small">{t.title}</div><div className="xs muted">{t.sub}</div></div>
              </div>
            ))}
          </Card>
        </div>

        <div className="col">
          <Card title="Quick WhatsApp">
            {["📄 Brochure", "📍 Site location pin", "🏠 Floor plan (2BHK)", "🎥 Walkthrough video"].map((x) => (
              <div className="list-row" key={x}><span style={{ flex: 1 }}>{x}</span>
                <button className="btn sm" disabled={sent.includes(x)} onClick={() => { setSent([...sent, x]); toast({ title: `${x.slice(2)} sent on WhatsApp` }); }}>{sent.includes(x) ? "Sent ✓" : "Send"}</button></div>
            ))}
          </Card>
          <Card title="Visits & tasks">
            <div className="list-row"><Badge tone="blue">Visit</Badge>{visit ? "Sat 26 Dec · 11:00 AM" : "Not booked yet"}</div>
            <div className="list-row"><Badge tone="amber">Task</Badge>Send parking details · today</div>
            <div className="list-row"><Badge tone="gray">Promise</Badge>&quot;Kal 4:30 call&quot; → follow-up set</div>
          </Card>
          <Card title="Other leads from same family">
            <div className="row nowrap"><Avatar name="SK" /><div><b className="small">Sunita Kulkarni</b><div className="xs muted">wife · Instagram · Call Back</div></div></div>
            <div className="xs muted mt8">Linked from call: &quot;meri wife ne bhi enquiry ki thi&quot;</div>
          </Card>
        </div>
      </div>
      {wa && <WhatsAppModal lead={{ id, name, mobile: "98xxxx4410", status: "interested" }} onClose={() => setWa(false)} />}
    </Page>
  );
}

