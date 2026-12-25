"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCheckIcon, FileTextIcon, ImageIcon, MapPinIcon, PaperclipIcon, SendIcon, SmileIcon, UploadIcon, XIcon, ZapIcon } from "lucide-react";
import { Modal, useToast } from "./interactive";
import { Avatar } from "./ui";
import { StatusPill } from "./status-fields";
import type { Lead } from "@/lib/data";

type Att = { kind: "pdf" | "image" | "location"; name: string; size?: string };

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
type Msg = { me: boolean; text: string; time: string; tpl?: boolean; files?: Att[] };

const TEMPLATES: { label: string; text: string }[] = [
  { label: "Brochure", text: "Namaste 🙏 Please find our project brochure and floor plans attached. Let me know a good time for a site visit." },
  { label: "Site visit reminder", text: "Reminder: your site visit is scheduled for tomorrow. Looking forward to meeting you at the site office 🏠" },
  { label: "Missed your call", text: "Hi, we just tried calling you but couldn't connect. When would be a good time to talk?" },
  { label: "Price & offer", text: "Sharing the latest price list. We also have a limited-period launch offer — happy to explain the details." },
  { label: "Thank you", text: "Thank you for visiting us today 🙏 Do reach out for any questions. We'd love to help you book your home." },
];
const ATTACH: { kind: Att["kind"]; label: string; name: string; icon: typeof FileTextIcon }[] = [
  { kind: "pdf", label: "Brochure (PDF)", name: "Skyline_Brochure.pdf", icon: FileTextIcon },
  { kind: "pdf", label: "Floor plan", name: "2BHK_Floor_Plan.pdf", icon: FileTextIcon },
  { kind: "image", label: "Project photos", name: "Skyline_Photos.jpg", icon: ImageIcon },
  { kind: "location", label: "Site location", name: "Skyline Heights – site office", icon: MapPinIcon },
];
const EMOJIS = ["🙏", "👍", "😊", "🏠", "📍", "✅", "🔑", "💰"];

function seedThread(l: Pick<Lead, "name">): Msg[] {
  return [
    { me: true, text: `Namaste ${l.name.split(" ")[0]} ji 🙏 Thank you for your interest in Skyline Heights. How can we help you today?`, time: "10:47", tpl: true },
    { me: false, text: "Please share the brochure and price.", time: "10:49" },
  ];
}
const AttIcon = ({ kind }: { kind: Att["kind"] }) => (kind === "location" ? <MapPinIcon size={16} /> : kind === "image" ? <ImageIcon size={16} /> : <FileTextIcon size={16} />);

/** WhatsApp chat for one lead, in a centered modal. Templates & attachments fill the box first — you review, then Send. */
export function WhatsAppModal({ lead, onClose }: { lead: Pick<Lead, "id" | "name" | "mobile" | "status">; onClose: () => void }) {
  const toast = useToast();
  const [msgs, setMsgs] = useState<Msg[]>(() => seedThread(lead));
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Att[]>([]);
  const [pop, setPop] = useState<"tpl" | "attach" | "emoji" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  const focus = () => { const el = inputRef.current; if (el) { el.focus(); el.style.height = "auto"; el.style.height = Math.min(120, el.scrollHeight) + "px"; } };
  // templates & emojis go INTO the box — nothing is sent until you press Send
  const addText = (t: string) => { setText((v) => (v ? `${v}${v.endsWith(" ") ? "" : " "}${t}` : t)); setPop(null); setTimeout(focus, 0); };
  const addFile = (a: Att) => { setFiles((f) => (f.some((x) => x.name === a.name) ? f : [...f, a])); setPop(null); setTimeout(focus, 0); };
  const pickDevice = (list: FileList | null) => {
    if (!list || !list.length) return;
    const picked: Att[] = Array.from(list).map((f) => ({ kind: f.type.startsWith("image/") ? "image" : "pdf", name: f.name, size: fileSize(f.size) }));
    setFiles((f) => [...f, ...picked.filter((p) => !f.some((x) => x.name === p.name))]);
    setPop(null); setTimeout(focus, 0);
  };

  const send = () => {
    if (!text.trim() && !files.length) return;
    setMsgs((m) => [...m, { me: true, text: text.trim(), time: "Now", files: files.length ? files : undefined }]);
    setText(""); setFiles([]);
    if (inputRef.current) inputRef.current.style.height = "auto";
    toast({ title: `Message sent to ${lead.name}`, sub: "Saved on the lead timeline" });
  };

  return (
    <Modal open onClose={onClose} size="sm"
      title={<span className="wa-mh"><span className="wa-mh-av"><Avatar name={lead.name} size="sm" /><i className="wa-online" /></span><span className="wa-mh-t"><b>{lead.name}</b><span className="wa-mh-sub">+91 {lead.mobile} · online</span></span><StatusPill id={lead.status} /></span>}>
      <div className="wa-m" onClick={() => pop && setPop(null)}>
        <div className="wa-m-thread">
          <div className="wa-day">Today</div>
          {msgs.map((m, i) => (
            <div key={i} className={`wa-bub ${m.me ? "me" : ""}`}>
              {m.tpl && <span className="wa-tpl"><ZapIcon size={10} /> Template</span>}
              {m.files?.map((f) => <span key={f.name} className="wa-file"><AttIcon kind={f.kind} /><span className="wa-file-n">{f.name}{f.size && <span className="wa-file-s">{f.size}</span>}</span></span>)}
              {m.text && <span className="wa-txt">{m.text}</span>}
              <span className="wa-time">{m.time}{m.me && <CheckCheckIcon size={13} />}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* quick replies — tap to drop the text into the box, then edit and send */}
        <div className="wa-m-tpls">
          <span className="wa-qr-l"><ZapIcon size={12} /> Quick replies</span>
          {TEMPLATES.map((t) => <button key={t.label} className="wa-chip" onClick={() => addText(t.text)} title="Adds to the message box — review before sending">{t.label}</button>)}
        </div>

        {files.length > 0 && (
          <div className="wa-m-files">
            {files.map((f) => <span key={f.name} className="wa-fchip"><AttIcon kind={f.kind} /><span className="wa-file-n">{f.name}{f.size && <span className="wa-file-s">{f.size}</span>}</span><button aria-label="Remove" onClick={() => setFiles(files.filter((x) => x.name !== f.name))}><XIcon size={12} /></button></span>)}
          </div>
        )}

        <div className="wa-m-input">
          <div className="wa-ic-wrap">
            <button className="wa-ic" aria-label="Attach" title="Attach" onClick={(e) => { e.stopPropagation(); setPop(pop === "attach" ? null : "attach"); }}><PaperclipIcon size={18} /></button>
            <input ref={uploadRef} type="file" multiple hidden onChange={(e) => { pickDevice(e.target.files); e.target.value = ""; }} />
            {pop === "attach" && (
              <div className="wa-pop" onClick={(e) => e.stopPropagation()}>
                <button className="wa-pop-up" onClick={() => uploadRef.current?.click()}><UploadIcon size={15} /> Upload from device</button>
                <div className="wa-pop-div" />
                {ATTACH.map((a) => <button key={a.name} onClick={() => addFile({ kind: a.kind, name: a.name })}><a.icon size={15} /> {a.label}</button>)}
              </div>
            )}
          </div>
          <div className="wa-ic-wrap">
            <button className="wa-ic" aria-label="Emoji" title="Emoji" onClick={(e) => { e.stopPropagation(); setPop(pop === "emoji" ? null : "emoji"); }}><SmileIcon size={18} /></button>
            {pop === "emoji" && (
              <div className="wa-pop wa-emoji" onClick={(e) => e.stopPropagation()}>
                {EMOJIS.map((em) => <button key={em} onClick={() => addText(em)}>{em}</button>)}
              </div>
            )}
          </div>
          <textarea ref={inputRef} className="wa-ta" rows={1} placeholder="Type a message…" value={text}
            onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} autoFocus />
          <button className="wa-send" disabled={!text.trim() && !files.length} onClick={send} aria-label="Send"><SendIcon size={16} /></button>
        </div>
        <div className="wa-m-foot xs muted">Press Enter to send · Shift+Enter for a new line · <Link href="/whatsapp" className="link" onClick={onClose}>Full WhatsApp inbox →</Link></div>
      </div>
    </Modal>
  );
}
