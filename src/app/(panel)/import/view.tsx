"use client";

import { useState } from "react";
import { FileSpreadsheetIcon, InfinityIcon, UserPlusIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { useToast } from "@/components/interactive";
import { AddLeadModal } from "@/components/add-lead-modal";
import { addImportedLeads } from "@/lib/imported-leads";
import { saveLeadCols, useLeadCols } from "@/lib/lead-fields";
import { FileImport } from "./file-import";
import { FacebookSync } from "./facebook";

const TABS = [
  { id: "file", label: "Upload Excel / CSV", icon: FileSpreadsheetIcon },
  { id: "facebook", label: "Meta Lead Ads (Facebook & Instagram)", icon: InfinityIcon },
] as const;

export function ImportView({ initial }: { initial: "file" | "facebook" }) {
  const [tab, setTab] = useState<"file" | "facebook">(initial);
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const lf = useLeadCols();
  return (
    <Page title="Import Leads" crumb="Acme Realty / Leads / Import"
      actions={<button className="btn primary sm" onClick={() => setAdding(true)}><UserPlusIcon size={14} /> Add one lead</button>}>
      <div className="status-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`status-tab ${tab === t.id ? "on" : ""}`} onClick={() => { setTab(t.id); window.history.replaceState(null, "", t.id === "file" ? "/import" : "/import?source=facebook"); }}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>
      {tab === "file" ? <FileImport /> : <FacebookSync />}
      <AddLeadModal open={adding} onClose={() => setAdding(false)} onAdd={(lead, email, place) => {
        addImportedLeads([lead], email ? { [lead.id]: email } : {});
        saveLeadCols({ values: { ...lf.values, [lead.id]: place } });
        setAdding(false);
        toast({ title: `${lead.name} added`, sub: lead.owner ? `Assigned to ${lead.owner} · see it in All Leads` : "Unassigned · see it in All Leads" });
      }} />
    </Page>
  );
}
