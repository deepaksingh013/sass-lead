"use client";

import { useState } from "react";
import { CheckCircle2Icon, CopyIcon, GlobeIcon, Loader2Icon, MailIcon, ShieldCheckIcon, UnplugIcon, UsersIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Badge, Card, Note } from "@/components/ui";
import { Toggle, useToast } from "@/components/interactive";
import { FromLine } from "@/components/email-compose";
import { PICK_USERS } from "@/lib/data";
import { FALLBACK_ADDRESS, resolveFrom, saveEmailSettings, useEmailSettings } from "@/lib/email-settings";

export default function EmailSettingsPage() {
  const toast = useToast();
  const s = useEmailSettings();
  const [domain, setDomain] = useState(s.domain);
  const [verifying, setVerifying] = useState(false);
  const agents = PICK_USERS.filter((u) => !u.leave).map((u) => u.name);

  const records: [string, string, string][] = [
    ["TXT", `${domain}`, "v=spf1 include:mail.leadpilot.app ~all"],
    ["CNAME", `lp1._domainkey.${domain}`, "lp1.dkim.leadpilot.app"],
    ["CNAME", `lp2._domainkey.${domain}`, "lp2.dkim.leadpilot.app"],
    ["TXT", `_dmarc.${domain}`, "v=DMARC1; p=none; rua=mailto:dmarc@leadpilot.app"],
  ];

  const verify = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      saveEmailSettings({ domain, verified: true });
      toast({ title: `${domain} verified`, sub: `Emails now go from ${s.fromLocal}@${domain}` });
    }, 1800);
  };

  return (
    <Page title="Email Settings" crumb="Acme Realty / Setup / Email Settings">
      <div className="muted" style={{ marginTop: -6 }}>Choose which email ID your team&apos;s emails to customers go from.</div>

      {/* How sending is decided */}
      <Card title="How we pick the sender" sub="checked in this order, every time an agent sends">
        <div className="grid g3" style={{ gap: 10 }}>
          {[
            ["1", "Agent's own Gmail / Outlook", "If you allow it and the agent has connected it", s.allowPersonal ? "On" : "Off", s.allowPersonal ? "green" : "gray"],
            ["2", `Company ID · ${s.fromLocal}@${s.domain}`, "Once your domain is verified", s.verified ? "Verified" : "Not verified", s.verified ? "green" : "amber"],
            ["3", `LeadPilot fallback · ${FALLBACK_ADDRESS}`, "Only until your domain is verified", s.verified ? "Not needed" : "In use", s.verified ? "gray" : "amber"],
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
        {/* Company domain */}
        <Card title={<span className="row" style={{ gap: 8 }}><GlobeIcon size={16} /> Company email ID</span>} right={s.verified ? <Badge tone="green">✓ Verified</Badge> : <Badge tone="amber">Not verified</Badge>}>
          <div className="col" style={{ gap: 12 }}>
            <div className="grid g2">
              <div className="field"><label>Send from</label>
                <div className="row nowrap" style={{ gap: 4 }}>
                  <input className="input" value={s.fromLocal} onChange={(e) => saveEmailSettings({ fromLocal: e.target.value.replace(/[^a-z0-9._-]/gi, "").toLowerCase() || "sales" })} style={{ width: 110 }} />
                  <span className="muted">@</span>
                  <input className="input" value={domain} disabled={s.verified} onChange={(e) => setDomain(e.target.value.trim().toLowerCase())} />
                </div>
              </div>
              <div className="field"><label>Name customers see</label>
                <input className="input" value={s.displayFormat} onChange={(e) => saveEmailSettings({ displayFormat: e.target.value })} />
                <div className="xs muted">{"{agent}"} = agent&apos;s name</div>
              </div>
            </div>
            <FromLine from={{ via: s.verified ? "domain" : "fallback", address: s.verified ? `${s.fromLocal}@${s.domain}` : FALLBACK_ADDRESS, display: s.displayFormat.replaceAll("{agent}", "Priya Sharma") }} />

            {!s.verified ? (
              <>
                <div className="small"><b>Add these 4 records</b> in your domain&apos;s DNS (GoDaddy, Hostinger, Cloudflare…), then click Verify. Takes about 5 minutes.</div>
                <table className="tbl">
                  <thead><tr><th>Type</th><th>Name / Host</th><th>Value</th><th /></tr></thead>
                  <tbody>{records.map(([t, h, v]) => (
                    <tr key={h}><td><Badge tone="gray">{t}</Badge></td><td className="mono xs">{h}</td><td className="mono xs" style={{ maxWidth: 220, wordBreak: "break-all" }}>{v}</td>
                      <td><button className="btn xs" onClick={() => { navigator.clipboard?.writeText(v); toast({ title: "Copied", sub: h }); }}><CopyIcon size={12} /></button></td></tr>
                  ))}</tbody>
                </table>
                <button className="btn primary" disabled={verifying || !domain.includes(".")} onClick={verify}>
                  {verifying ? <><Loader2Icon size={15} style={{ animation: "spin 0.8s linear infinite" }} /> Checking DNS…</> : <><ShieldCheckIcon size={15} /> Verify domain</>}
                </button>
                <Note>Until then, emails go from <b>{FALLBACK_ADDRESS}</b> with your agent&apos;s name. They work, but may land in spam more often.</Note>
              </>
            ) : (
              <div className="row">
                <span className="row small" style={{ gap: 6, color: "var(--green)" }}><CheckCircle2Icon size={16} /> SPF, DKIM and DMARC are set. Emails won&apos;t go to spam.</span>
                <button className="btn sm ghost ml-auto" style={{ color: "var(--red)" }} onClick={() => { saveEmailSettings({ verified: false }); toast({ title: "Domain removed", sub: "Emails will use the LeadPilot fallback" }); }}>Remove domain</button>
              </div>
            )}
          </div>
        </Card>

        {/* Personal mailboxes */}
        <Card title={<span className="row" style={{ gap: 8 }}><UsersIcon size={16} /> Agents&apos; own Gmail / Outlook</span>}>
          <div className="toggle-row">
            <Toggle on={s.allowPersonal} onChange={(v) => saveEmailSettings({ allowPersonal: v })} />
            <div><b className="small">Let agents connect their own mailbox</b><div className="xs muted">Their emails then go from their own ID, e.g. priya@{s.domain}</div></div>
          </div>
          {s.allowPersonal && (
            <div className="field mt12">
              <label>If an agent&apos;s mailbox gets disconnected</label>
              <div className="col" style={{ gap: 6 }}>
                {([["fallback", `Send from the company ID instead (${s.fromLocal}@${s.domain})`], ["block", "Stop their emails and ask them to reconnect"]] as const).map(([v, l]) => (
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
                      {f.via === "personal" ? `${box!.provider === "google" ? "Gmail" : "Outlook"} connected` : box?.status === "expired" && s.allowPersonal ? <span style={{ color: "#b45309" }}>{box.provider === "google" ? "Gmail" : "Outlook"} disconnected</span> : f.via === "domain" ? "Company ID" : "Fallback"}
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
