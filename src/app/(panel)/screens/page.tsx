import Link from "next/link";
import { Page } from "@/components/shell";
import { SCREEN_INDEX } from "@/lib/nav";
import { DEMO_USERS } from "@/lib/auth";

export const metadata = { title: "All screens" };

export default function ScreensIndex() {
  return (
    <Page title="All Screens Index" crumb="LeadPilot / Panel screen map">
      <div className="hero">
        <h2 style={{ fontSize: 24 }}>LeadPilot CRM — 68 panel screens</h2>
        <p className="mt8" style={{ opacity: 0.9 }}>Every screen from the spec, built with static data. Click any screen to open it. Super Admin screens (64–68, 20) need the Super Admin login.</p>
        <div className="row mt12">
          {DEMO_USERS.map((u) => <span key={u.email} className="badge" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }}>{u.title}: {u.email} / {u.password}</span>)}
        </div>
      </div>
      <div className="grid g5">
        {SCREEN_INDEX.map((g) => (
          <div key={g.group} className="card idx-col" style={{ borderTopColor: g.color }}>
            <h3 style={{ fontSize: 14, marginBottom: 8 }}>{g.group}</h3>
            {g.items.map(([n, label, href]) => (
              <Link key={n} href={href} className="idx-item"><b style={{ color: g.color }}>{String(n).padStart(2, "0")}</b>{label}</Link>
            ))}
          </div>
        ))}
      </div>
    </Page>
  );
}
