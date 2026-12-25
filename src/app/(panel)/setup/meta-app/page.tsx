"use client";

import Link from "next/link";
import { InfinityIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { useToast } from "@/components/interactive";
import { CopyRow, OwnApiCard } from "@/components/own-api";
import { META_REDIRECT, META_WEBHOOK, newVerifyToken, saveMetaApp, useMetaApp } from "@/lib/meta-app";

/** Setup → Meta App: the client's own app from Meta for Developers, used to bring their Lead Ads leads */
export default function MetaAppSetup() {
  const toast = useToast();
  const app = useMetaApp();
  if (app === undefined) return <Page title="Meta App" crumb="Acme Realty / Setup / Meta App"><div /></Page>;
  return (
    <Page title="Meta App" crumb="Acme Realty / Setup / Meta App">
      <OwnApiCard
        icon={<span className="avatar" style={{ background: "#0866ff", color: "#fff" }}><InfinityIcon size={18} /></span>}
        title="Your own Meta app" sub="Facebook and Instagram leads come into the CRM through your app."
        saved={!!app} last4={app?.last4}
        rows={app ? [["App ID", app.appId], ["App secret", `••••••••${app.last4}`]] : []}
        start={{ appId: app?.appId ?? "", secret: "" }}
        fields={[
          { key: "appId", label: "App ID", hint: "Meta for Developers → Your app → App settings → Basic", ph: "e.g. 1029384756102938", numeric: true, check: (v) => (/^\d{10,20}$/.test(v) ? "" : "Numbers only, at least 10 digits") },
          { key: "secret", label: "App secret", hint: "Same page, click Show next to App secret", ph: "Paste app secret", secret: true, check: (v) => (/^[a-f0-9]{32}$/i.test(v) ? "" : "Paste the full secret (32 letters and numbers)") },
        ]}
        onSave={(v) => {
          saveMetaApp({ appId: v.appId, last4: v.secret ? v.secret.slice(-4) : app!.last4, verifyToken: app?.verifyToken ?? newVerifyToken() });
          toast({ title: "Meta app saved", sub: app ? undefined : "Now paste the 3 values below in your Meta app" });
        }}
        onRemove={() => { saveMetaApp(null); toast({ title: "Meta app removed", actions: [{ label: "Undo", light: true, onClick: () => saveMetaApp(app) }] }); }}
      />
      {app && (
        <div className="card wa-setup">
          <div><b style={{ fontSize: 15 }}>Paste these in your Meta app</b><div className="small muted">Needed once, so Meta can send new leads here.</div></div>
          <CopyRow label="Callback URL" value={META_WEBHOOK} hint="Your app → Webhooks → Page → Callback URL. Then subscribe to “leadgen”." />
          <CopyRow label="Verify token" value={app.verifyToken} hint="Same place, under Callback URL" />
          <CopyRow label="Login redirect URL" value={META_REDIRECT} hint="Your app → Facebook Login → Settings → Valid OAuth Redirect URIs" />
          <div className="row small"><span className="muted">After this, connect your Page and choose lead forms.</span><Link href="/import?source=facebook" className="btn sm ml-auto">Connect Page</Link></div>
        </div>
      )}
    </Page>
  );
}
