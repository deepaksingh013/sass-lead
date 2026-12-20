"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { FileImport } from "./file-import";
import { FacebookSync } from "./facebook";

const TABS = [
  { id: "file", label: "⇪ Upload file (CSV / Excel)" },
  { id: "facebook", label: "∞ Meta Lead Ads (Facebook & Instagram)" },
] as const;

export function ImportView({ initial }: { initial: "file" | "facebook" }) {
  const [tab, setTab] = useState<"file" | "facebook">(initial);
  return (
    <Page title="Import Leads" crumb="Acme Realty / Leads / Import">
      <div className="status-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`status-tab ${tab === t.id ? "on" : ""}`} onClick={() => { setTab(t.id); window.history.replaceState(null, "", t.id === "file" ? "/import" : "/import?source=facebook"); }}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "file" ? <FileImport /> : <FacebookSync />}
    </Page>
  );
}
