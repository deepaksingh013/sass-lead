"use client";

import { useState } from "react";
import { MailIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { useToast } from "@/components/interactive";
import { OwnApiCard, type ApiField } from "@/components/own-api";
import { EMAIL_APIS, saveEmailSettings, useEmailSettings, type EmailApiKind } from "@/lib/email-settings";

const need = (what: string, n = 1) => (v: string) => (v.length >= n ? "" : what);
const FIELDS: Record<EmailApiKind, ApiField[]> = {
  smtp: [
    { key: "host", label: "SMTP server", hint: "From your email company's SMTP settings", ph: "e.g. smtp.zoho.in", check: (v) => (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v) ? "" : "Enter the server name, e.g. smtp.zoho.in") },
    { key: "port", label: "Port", hint: "Usually 587 or 465", ph: "587", numeric: true, check: (v) => (/^\d{2,5}$/.test(v) && Number(v) <= 65535 ? "" : "Enter the port number, e.g. 587") },
    { key: "user", label: "Username", hint: "Mostly your full email ID", ph: "e.g. sales@company.in", check: need("Enter the username") },
    { key: "secret", label: "Password", hint: "Use an app password if your email has one", ph: "Paste password", secret: true, check: need("Enter the password", 6) },
  ],
  sendgrid: [
    { key: "secret", label: "API key", hint: "SendGrid → Settings → API Keys", ph: "Starts with SG.", secret: true, check: (v) => (/^SG\..{20,}/.test(v) ? "" : "Paste the full key, it starts with SG.") },
  ],
  ses: [
    { key: "region", label: "AWS region", hint: "Where your SES account is", ph: "e.g. ap-south-1", check: (v) => (/^[a-z]{2}(-[a-z]+)+-\d$/.test(v) ? "" : "Enter the region, e.g. ap-south-1") },
    { key: "user", label: "Access key ID", hint: "AWS → IAM → Users → Security credentials", ph: "Starts with AKIA", check: need("Paste the full access key ID", 16) },
    { key: "secret", label: "Secret access key", hint: "Shown once when you make the key", ph: "Paste secret key", secret: true, check: need("Paste the full secret key", 30) },
  ],
};
const FROM: ApiField = { key: "from", label: "Send emails from", hint: "The email ID customers will see. It must be allowed in your email account", ph: "e.g. sales@company.in", check: (v) => (/^\S+@\S+\.\S+$/.test(v) ? "" : "Enter a correct email ID") };

/** Setup → Email API: the client's own email service sends the team's emails */
export default function EmailApiSetup() {
  const toast = useToast();
  const { api } = useEmailSettings();
  const [picked, setPicked] = useState<EmailApiKind | null>(null);
  const kind = picked ?? api?.kind ?? "smtp";
  const same = api?.kind === kind;
  return (
    <Page title="Email API" crumb="Acme Realty / Setup / Email API">
      <OwnApiCard
        icon={<span className="avatar" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}><MailIcon size={18} /></span>}
        title="Your own email service" sub="Your team's emails to customers go from your email ID. You pay your email company directly."
        saved={!!api} last4={same ? api?.last4 : undefined}
        rows={api ? [
          ["Service", EMAIL_APIS[api.kind]], ["Emails go from", api.from],
          ...(api.host ? [["SMTP server", `${api.host} : ${api.port}`] as [string, string]] : []),
          ...(api.region ? [["AWS region", api.region] as [string, string]] : []),
          ...(api.user ? [[api.kind === "ses" ? "Access key ID" : "Username", api.user] as [string, string]] : []),
          [api.kind === "smtp" ? "Password" : api.kind === "ses" ? "Secret access key" : "API key", `••••••••${api.last4}`],
        ] : []}
        start={api ? { from: api.from, host: api.host ?? "", port: api.port ?? "", user: api.user ?? "", region: api.region ?? "" } : {}}
        fields={[...FIELDS[kind], FROM]}
        picker={
          <div className="field"><label>Email service</label>
            <div className="ac-plans oa-kinds" role="radiogroup" aria-label="Email service">
              {([["smtp", "Zoho, Gmail, Hostinger, etc."], ["sendgrid", "One API key"], ["ses", "AWS account"]] as const).map(([k, d]) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} className={`ac-plan ${kind === k ? "on" : ""}`} onClick={() => setPicked(k)}><b>{EMAIL_APIS[k]}</b><span>{d}</span></button>
              ))}
            </div>
          </div>}
        onSave={(v) => {
          const { secret, from, ...rest } = v;
          saveEmailSettings({ api: { kind, from: from.toLowerCase(), last4: secret ? secret.slice(-4) : api!.last4, ...rest } });
          setPicked(null);
          toast({ title: "Email API saved", sub: `Emails go from ${from.toLowerCase()}` });
        }}
        onRemove={() => { saveEmailSettings({ api: null }); setPicked(null); toast({ title: "Email API removed", actions: [{ label: "Undo", light: true, onClick: () => saveEmailSettings({ api }) }] }); }}
      />
    </Page>
  );
}
