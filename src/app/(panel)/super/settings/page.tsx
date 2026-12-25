"use client";

import { Page } from "@/components/shell";
import { Card } from "@/components/ui";
import { ToggleRow, useToast } from "@/components/interactive";
import { Select } from "@/components/select";

export default function Settings() {
  const toast = useToast();
  return (
    <Page title="Settings" crumb="LeadPilot / Super Admin / Settings" actions={<button className="btn primary sm" onClick={() => toast({ title: "Platform settings saved" })}>Save</button>}>
      <div className="grid g2">
        <Card title="Platform">
          <div className="field"><label>Product name</label><input className="input" defaultValue="LeadPilot" /></div>
          <div className="field mt12"><label>Support email</label><input className="input" defaultValue="support@leadpilot.app" /></div>
          <div className="field mt12"><label>Default trial length</label><Select options={["14 days", "7 days", "1 month", "2 months (maximum)"]} /></div>
        </Card>
        <Card title="Security">
          <ToggleRow on>Require 2FA for super admins</ToggleRow>
          <ToggleRow on sub="Support login needs client admin approval">Consent before &quot;Login as&quot;</ToggleRow>
          <ToggleRow on>Session timeout after 30 min idle</ToggleRow>
          <ToggleRow>IP allow-list for super admin</ToggleRow>
        </Card>
        <Card title="Integrations">
          <ToggleRow on>Airtel IQ</ToggleRow>
          <div className="xs muted mt8">WhatsApp, email, Meta and Sarvam: every client adds their own API.</div>
        </Card>
        <Card title="Notifications">
          <ToggleRow on>Daily platform health email</ToggleRow>
          <ToggleRow on>Alert when client health &lt; 50</ToggleRow>
          <ToggleRow on>Alert on failed transcription &gt; 2%</ToggleRow>
        </Card>
      </div>
    </Page>
  );
}
