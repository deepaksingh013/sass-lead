"use client";

import Link from "next/link";
import { MailIcon, UnplugIcon, UsersIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Badge, Card, Note } from "@/components/ui";
import { Toggle, useToast } from "@/components/interactive";
import { FromLine } from "@/components/email-compose";
import { PICK_USERS } from "@/lib/data";
import { EMAIL_APIS, resolveFrom, saveEmailSettings, useEmailSettings } from "@/lib/email-settings";

export default function EmailSettingsPage() {
  const toast = useToast();
  const s = useEmailSettings();
  const agents = PICK_USERS.filter((u) => !u.leave).map((u) => u.name);

  return (
    <Page title="Email Settings" crumb="Acme Realty / Setup / Email Settings">
      <div className="muted" style={{ marginTop: -6 }}>Choose which email ID your team&apos;s emails to customers go from.</div>

      {/* How sending is decided */}
      <Card title="How we pick the sender" sub="checked in this order, every time an agent sends">
        <div className="grid g2" style={{ gap: 10 }}>
          {[
            ["1", "Agent's own Gmail / Outlook", "If you allow it and the agent has connected it", s.allowPersonal ? "On" : "Off", s.allowPersonal ? "green" : "gray"],
            ["2", `Company ID${s.api ? ` · ${s.api.from}` : ""}`, "Sent with your own Email API", s.api ? "On" : "Not added", s.api ? "green" : "amber"],
          ].map(([n, t, sub, b, tone]) => (
            <div key={n} className="card row" style={{ gap: 10, padding: 12, alignItems: "flex-start" }}>
              <span style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--primary-soft)", color: "var(--primary)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>{n}</span>
              <div style={{ flex: 1, minWidth: 0 }}><b className="small">{t}</b><div className="xs muted">{sub}</div></div>
              <Badge tone={tone as "green"}>{b}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid g2" style={{ alignItems: "start" }}>
        {/* Company ID: goes through the client's own email API */}
        <Card title={<span className="row" style={{ gap: 8 }}><MailIcon size={16} /> Company email ID</span>} right={<Link href="/setup/email-api" className="btn sm">{s.api ? "Change" : "Add Email API"}</Link>}>
          <div className="col" style={{ gap: 12 }}>
            {s.api ? (
              <div><div className="kv"><span>Emails go from</span><span>{s.api.from}</span></div><div className="kv"><span>Email API</span><span>{EMAIL_APIS[s.api.kind]}</span></div></div>
            ) : <Note>Add your Email API first. Until then, only agents with their own Gmail or Outlook can send emails.</Note>}
            <div className="field"><label htmlFor="es-name">Name customers see</label>
              <input id="es-name" className="input" value={s.displayFormat} onChange={(e) => saveEmailSettings({ displayFormat: e.target.value })} />
              <div className="xs muted">{"{agent}"} = agent&apos;s name</div>
            </div>
            {s.api && <FromLine from={{ via: "domain", address: s.api.from, display: s.displayFormat.replaceAll("{agent}", "Priya Sharma") }} />}
          </div>
        </Card>

        {/* Personal mailboxes */}
        <Card title={<span className="row" style={{ gap: 8 }}><UsersIcon size={16} /> Agents&apos; own Gmail / Outlook</span>}>
          <div className="toggle-row">
            <Toggle on={s.allowPersonal} onChange={(v) => saveEmailSettings({ allowPersonal: v })} />
            <div><b className="small">Let agents connect their own mailbox</b><div className="xs muted">Their emails then go from their own ID, e.g. priya@acmerealty.in</div></div>
          </div>
          {s.allowPersonal && (
            <div className="field mt12">
              <label>If an agent&apos;s mailbox gets disconnected</label>
              <div className="col" style={{ gap: 6 }}>
                {([["fallback", `Send from the company ID instead${s.api ? ` (${s.api.from})` : ""}`], ["block", "Stop their emails and ask them to reconnect"]] as const).map(([v, l]) => (
                  <label key={v} className="row small" style={{ gap: 8, cursor: "pointer" }}><input type="radio" name="disc" checked={s.onDisconnect === v} onChange={() => saveEmailSettings({ onDisconnect: v })} /> {l}</label>
                ))}
              </div>
            </div>
          )}
          <table className="tbl mt12">
            <thead><tr><th>Agent</th><th>Sends from</th><th /></tr></thead>
            <tbody>{agents.map((a) => {
              const f = resolveFrom(s, a);
              const box = s.mailboxes[a];
              return (
                <tr key={a}>
                  <td><div className="row nowrap" style={{ gap: 8 }}><Avatar name={a} size="sm" /><span className="small">{a}</span></div></td>
                  <td>
                    <div className="small">{f.address ?? <span style={{ color: "var(--red)" }}>Blocked</span>}</div>
                    <div className="xs muted">
                      {f.via === "personal" ? `${box!.provider === "google" ? "Gmail" : "Outlook"} connected` : box?.status === "expired" && s.allowPersonal ? <span style={{ color: "#b45309" }}>{box.provider === "google" ? "Gmail" : "Outlook"} disconnected</span> : f.via === "domain" ? "Company ID" : "Email API not added"}
                    </div>
                  </td>
                  <td>{box && <button className="btn xs ghost" title="Remove mailbox" onClick={() => { const m = { ...s.mailboxes }; delete m[a]; saveEmailSettings({ mailboxes: m }); toast({ title: `${a}'s mailbox removed` }); }}><UnplugIcon size={13} /></button>}</td>
                </tr>
              );
            })}</tbody>
          </table>
          <div className="xs muted mt8">Agents connect their mailbox themselves from the Email page.</div>
        </Card>
      </div>

      <Card title={<span className="row" style={{ gap: 8 }}><MailIcon size={16} /> Good to know</span>}>
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Customer replies always come back into LeadPilot, on the right lead, whichever ID was used.</li>
          <li>Only emails with your leads are brought in from an agent&apos;s mailbox, never their personal emails.</li>
          <li>When an agent leaves, deactivate them in Users. Their mailbox is disconnected and the email history stays on the leads.</li>
          <li>Login, OTP and invite emails come from LeadPilot (no-reply@leadpilot.app), not from your ID.</li>
        </ul>
      </Card>
    </Page>
  );
}
