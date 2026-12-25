"use client";

import { useState } from "react";
import { CheckCircle2Icon, EyeIcon, EyeOffIcon, LockIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { useToast } from "@/components/interactive";
import { WhatsAppIcon } from "@/components/icons";
import { saveWhatsAppApi, useWhatsAppApi } from "@/lib/whatsapp-api";

/** Setup → WhatsApp API: the client connects their own WhatsApp Business (Meta Cloud API) account */
export default function WhatsAppSetup() {
  const toast = useToast();
  const api = useWhatsAppApi();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ number: "", phoneId: "", wabaId: "", token: "" });
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const digits = (v: string) => v.replace(/\D/g, "");
  const bad = {
    number: digits(f.number).length < 10 ? "Enter the full number" : "",
    phoneId: digits(f.phoneId).length < 10 ? "Numbers only, at least 10 digits" : "",
    wabaId: digits(f.wabaId).length < 10 ? "Numbers only, at least 10 digits" : "",
    token: f.token.trim().length < 20 ? "Paste the full token" : "",
  };
  const save = () => {
    setTried(true);
    if (Object.values(bad).some(Boolean)) return;
    saveWhatsAppApi({ number: f.number.trim(), phoneId: digits(f.phoneId), wabaId: digits(f.wabaId), last4: f.token.trim().slice(-4), at: "Just now" });
    setF({ number: "", phoneId: "", wabaId: "", token: "" }); setTried(false); setEdit(false); setShow(false);
    toast({ title: "WhatsApp API saved", sub: "Messages go from your own number" });
  };
  const field = (k: keyof typeof f, label: string, hint: string, ph: string) => (
    <div className="field"><label htmlFor={`wa-${k}`}>{label}</label>
      <div className="row nowrap" style={{ gap: 6 }}>
        <input id={`wa-${k}`} className="input" autoComplete="off" type={k === "token" && !show ? "password" : "text"} inputMode={k === "token" ? undefined : "numeric"} value={f[k]} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        {k === "token" && <button type="button" className="btn" aria-label={show ? "Hide token" : "Show token"} onClick={() => setShow(!show)}>{show ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}</button>}
      </div>
      <div className="xs" style={{ color: tried && bad[k] ? "var(--red)" : "var(--muted)" }}>{(tried && bad[k]) || hint}</div>
    </div>
  );
  if (api === undefined) return <Page title="WhatsApp API" crumb="Acme Realty / Setup / WhatsApp API"><div /></Page>;
  return (
    <Page title="WhatsApp API" crumb="Acme Realty / Setup / WhatsApp API">
      <div className="card wa-setup">
        <div className="row nowrap" style={{ gap: 12 }}>
          <WhatsAppIcon size={30} />
          <div style={{ flex: 1 }}><b style={{ fontSize: 15 }}>Your own WhatsApp Business account</b><div className="small muted">Messages go from your number. Meta bills you directly.</div></div>
          {api ? <span className="badge t-green"><CheckCircle2Icon size={13} /> Added</span> : <span className="badge t-amber">Not added</span>}
        </div>
        {api && !edit ? (<>
          <div>
            <div className="kv"><span>WhatsApp number</span><span>{api.number}</span></div>
            <div className="kv"><span>Phone number ID</span><span>{api.phoneId}</span></div>
            <div className="kv"><span>Business account ID</span><span>{api.wabaId}</span></div>
            <div className="kv"><span>Access token</span><span>••••••••{api.last4}</span></div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn" onClick={() => { setF({ number: api.number, phoneId: api.phoneId, wabaId: api.wabaId, token: "" }); setEdit(true); }}>Change</button>
            <button type="button" className="btn ghost" style={{ color: "var(--red)" }} onClick={() => { saveWhatsAppApi(null); toast({ title: "WhatsApp API removed", actions: [{ label: "Undo", light: true, onClick: () => saveWhatsAppApi(api) }] }); }}>Remove</button>
          </div>
        </>) : (<>
          <div className="grid g2">
            {field("number", "WhatsApp number", "The number customers will see", "+91 98200 14410")}
            {field("phoneId", "Phone number ID", "Meta → WhatsApp → API Setup", "e.g. 106540352242922")}
            {field("wabaId", "Business account ID", "Meta → WhatsApp → API Setup", "e.g. 102290129340398")}
            {field("token", "Permanent access token", "Meta → Business settings → System users", "Paste token")}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="xs muted row" style={{ gap: 5 }}><LockIcon size={12} /> Only the last 4 characters are shown after saving</span>
            {edit && <button type="button" className="btn ml-auto" onClick={() => setEdit(false)}>Cancel</button>}
            <button type="button" className={`btn primary ${edit ? "" : "ml-auto"}`} onClick={save}>Save</button>
          </div>
        </>)}
      </div>
    </Page>
  );
}
