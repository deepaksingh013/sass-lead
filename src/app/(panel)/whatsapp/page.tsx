"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useWhatsAppApi } from "@/lib/whatsapp-api";
import { Page, useUser } from "@/components/shell";
import { Avatar, Badge, Card, Note } from "@/components/ui";
import { Chips, useToast } from "@/components/interactive";
import { PaperclipIcon, PhoneIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";

type Msg = { me: boolean; text: string; time: string; tpl?: boolean };
const CHATS: { name: string; last: string; time: string; unread: number; status: string; msgs: Msg[] }[] = [
  { name: "Ravi Kulkarni", last: "Sunday 11 baje theek hai", time: "10:52", unread: 2, status: "Interested", msgs: [
    { me: true, text: "Namaste Ravi ji 🙏 Skyline Heights 2BHK brochure attached. Site visit kab rakhein?", time: "10:47", tpl: true },
    { me: false, text: "Thanks. Price thoda zyada hai, koi offer hai?", time: "10:49" },
    { me: true, text: "Sunday site visit pe sab details dete hain?", time: "10:50" },
    { me: false, text: "Sunday 11 baje theek hai", time: "10:52" },
  ] },
  { name: "Anita Rao", last: "Brochure mil gaya, thanks", time: "10:31", unread: 0, status: "Follow-up", msgs: [{ me: true, text: "Hi Anita, brochure attached 📎", time: "10:20", tpl: true }, { me: false, text: "Brochure mil gaya, thanks", time: "10:31" }] },
  { name: "Mohit Gupta", last: "📍 Location shared", time: "09:58", unread: 1, status: "Site Visit", msgs: [{ me: true, text: "📍 Skyline Heights site office location", time: "09:58" }] },
  { name: "Pooja Shah", last: "Call me after 6 pm", time: "Yesterday", unread: 0, status: "Call Back", msgs: [{ me: false, text: "Call me after 6 pm", time: "Yesterday" }] },
  { name: "Irfan Ali", last: "Template: Site visit reminder", time: "Yesterday", unread: 0, status: "Interested", msgs: [{ me: true, text: "Reminder: your site visit is tomorrow at 4 PM 🏠", time: "Yesterday", tpl: true }] },
];
const TEMPLATES = ["Brochure", "Site visit reminder", "Missed your call", "Project location", "Thank you after visit"];

export default function WhatsApp() {
  const toast = useToast();
  const user = useUser();
  const [active, setActive] = useState(0);
  const [chats, setChats] = useState(CHATS);
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const c = chats[active];
  const send = (t: string, tpl = false) => {
    if (!t.trim()) return;
    setChats(chats.map((x, i) => (i === active ? { ...x, last: t, time: "Now", msgs: [...x.msgs, { me: true, text: t, time: "Now", tpl }] } : x)));
    setText("");
  };
  const sendFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const names = Array.from(list).map((f) => `📎 ${f.name}`);
    setChats(chats.map((x, i) => (i === active ? { ...x, last: names[names.length - 1], time: "Now", msgs: [...x.msgs, ...names.map((n) => ({ me: true, text: n, time: "Now" }))] } : x)));
    toast({ title: `Sent ${list.length} file${list.length > 1 ? "s" : ""} to ${c.name}` });
  };
  const api = useWhatsAppApi();
  return (
    <Page title="WhatsApp" crumb={`Acme Realty / WhatsApp${user?.role === "agent" ? " · my chats" : " · all team chats"}`}>
      {api === null && user?.role === "admin" && (
        <div className="wa-need"><b>Add your WhatsApp API</b> <span>so messages go from your own number.</span><Link href="/setup/whatsapp" className="btn sm ml-auto">Add WhatsApp API</Link></div>
      )}
      <div className="grid g4">
        <div className="card stat"><div className="label">Chats today</div><div className="value">184</div></div>
        <div className="card stat"><div className="label">Templates sent</div><div className="value">612</div><div className="hint green">96% delivered</div></div>
        <div className="card stat"><div className="label">Reply rate</div><div className="value">41%</div></div>
        <div className="card stat warn"><div className="label">Unanswered &gt; 1 hr</div><div className="value">7</div></div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: "300px 1fr 280px" }}>
        <Card title="Chats" flush>
          <div style={{ padding: 10, borderBottom: "1px solid var(--line)" }}><SearchBox value={q} onChange={setQ} placeholder="Search name or message" /></div>
          {q && !chats.some((x) => matches(q, x.name, x.last, x.status)) && <NoResults q={q} onClear={() => setQ("")} />}
          {chats.map((x, i) => !matches(q, x.name, x.last, x.status) ? null : (
            <div key={x.name} className="list-row" style={{ padding: "10px 14px", cursor: "pointer", background: i === active ? "#eef2ff" : undefined }} onClick={() => { setActive(i); setChats(chats.map((y, j) => (j === i ? { ...y, unread: 0 } : y))); }}>
              <Avatar name={x.name} size="sm" />
              <div style={{ flex: 1, minWidth: 0 }}><b className="small">{x.name}</b><div className="xs muted" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.last}</div></div>
              <div style={{ textAlign: "right" }}><div className="xs muted">{x.time}</div>{x.unread > 0 && <span className="badge t-green">{x.unread}</span>}</div>
            </div>
          ))}
        </Card>
        <div className="card col" style={{ padding: 0, gap: 0 }}>
          <div className="row" style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}><Avatar name={c.name} size="sm" /><b>{c.name}</b><Badge tone="violet">{c.status}</Badge></div>
          <div className="col" style={{ padding: 16, minHeight: 340, background: "#f0fdf4", gap: 8 }}>
            {c.msgs.map((m, i) => (
              <div key={i} style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "72%", background: m.me ? "#dcfce7" : "#fff", border: "1px solid var(--line)", borderRadius: 10, padding: "8px 10px", fontSize: 13 }}>
                {m.tpl && <div className="xs muted">Template</div>}{m.text}<div className="xs muted" style={{ textAlign: "right" }}>{m.time} {m.me && "✓✓"}</div>
              </div>
            ))}
          </div>
          <div className="row" style={{ padding: 12, borderTop: "1px solid var(--line)" }}>
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => { sendFiles(e.target.files); e.target.value = ""; }} />
            <button className="btn ghost" title="Attach file from device" onClick={() => fileRef.current?.click()}><PaperclipIcon size={16} /></button>
            <input className="input" placeholder="Type a message…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} />
            <button className="btn primary" onClick={() => send(text)}>Send</button>
          </div>
        </div>
        <div className="col">
          <Card title="Quick templates">
            {TEMPLATES.map((t) => <button key={t} className="btn sm" style={{ width: "100%", justifyContent: "flex-start", marginBottom: 6 }} onClick={() => { send(`[${t}]`, true); toast({ title: `Template sent to ${c.name}`, sub: t }); }}>{t}</button>)}
          </Card>
          <Card title="Update lead">
            <Chips options={["Interested", "Site Visit", "Call Back", "Not Interested"]} value={c.status} soft onChange={(v) => { setChats(chats.map((x, i) => (i === active ? { ...x, status: String(v) } : x))); toast({ title: `${c.name} → ${v}` }); }} />
          </Card>
          <Note tone="green">Chats are saved on the lead timeline and move with the lead on transfer.</Note>
        </div>
      </div>
    </Page>
  );
}
