"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { LogInIcon } from "lucide-react";
import { SESSION_COOKIE } from "@/lib/auth";
import { useImp, type Imp } from "./imp";
import { MY_CLIENT_ID, type Client } from "@/lib/clients";
import {
  IMP_COOKIE, SESSION_MS, endSession, getSupportAccess, impCookie, lengthText, logPage, startSession, useSupportAccess,
} from "@/lib/support-access";
import { whenText } from "@/lib/when";

/* ---------------------------------------------------------------------------
 * "Login as": Super Admin opens a client's panel straight away, as their Admin.
 * Only Super Admin sees it: the banner (in their own browser) and the session log.
 * The client's team is not shown anything. Ends by itself after 8 hours.
 * ------------------------------------------------------------------------- */

/** which client the open panel belongs to (the session's client, or our demo client) */
export const useMyClientId = () => useImp()?.clientId ?? MY_CLIENT_ID;

function leave(clientId: string) {
  document.cookie = `${IMP_COOKIE}=; path=/; max-age=0`;
  document.cookie = `${SESSION_COOKIE}=super; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
  window.location.href = `/super/clients/${clientId}`;
}

/** end the open session and go back to the Super Admin panel (used by the user menu) */
export function backToSuperAdmin(imp: Imp) {
  endSession(imp.sessionId);
  leave(imp.clientId);
}

/** one click: start the session and open the client's dashboard */
export function loginAs(client: Pick<Client, "id" | "name">) {
  const s = startSession(client.id, client.name);
  const maxAge = Math.floor(SESSION_MS / 1000);
  document.cookie = `${IMP_COOKIE}=${impCookie(client.id, s.id)}; path=/; max-age=${maxAge}; samesite=lax`;
  document.cookie = `${SESSION_COOKIE}=admin; path=/; max-age=${maxAge}; samesite=lax`;
  window.location.href = "/dashboard";
}

export function LoginAsButton({ client, small = true }: { client: Client; small?: boolean }) {
  return <button className={`btn ${small ? "xs" : "sm"}`} title={`Open ${client.name}'s panel as their Admin`} onClick={() => loginAs(client)}><LogInIcon size={small ? 12 : 14} /> Login as</button>;
}

/**
 * No visible bar — just the background watcher during a session: it writes every page to the
 * log and ends the session by itself after 8 hours (or if it was closed elsewhere).
 */
export function SupportBanner({ imp }: { imp: Imp }) {
  const path = usePathname();

  useEffect(() => {
    const check = () => {
      const s = getSupportAccess().sessions.find((x) => x.id === imp.sessionId);
      const over = !s || !!s.end || (!!s.until && new Date(s.until).getTime() <= Date.now());
      if (over) {
        if (s && !s.end) endSession(s.id, "Time up");
        leave(imp.clientId);
      }
    };
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, [imp]);

  // every page opened goes into the session log
  useEffect(() => { logPage(imp.sessionId, path); }, [imp.sessionId, path]);

  return null;
}

/* ───────────── Super Admin: session log (client detail + Audit Logs) ───────────── */
export function SessionLog({ clientId }: { clientId?: string }) {
  const st = useSupportAccess();
  const rows = st.sessions.filter((s) => !clientId || s.clientId === clientId);
  return (
    <div className="card flush">
      <div className="imp-lh"><b>Login-as sessions</b><span className="xs muted">{rows.length} total</span></div>
      {rows.length === 0 ? <div className="muted small" style={{ padding: "4px 16px 16px" }}>No sessions yet.</div> : (
        <div className="cs-scroll">
          <table className="tbl">
            <thead><tr><th>Started</th>{!clientId && <th>Client</th>}<th>By</th><th>Pages opened</th><th>Length</th><th>Ended by</th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}>
                <td className="nowrap small">{whenText(s.start)}</td>{!clientId && <td className="small"><b>{s.clientName}</b></td>}<td className="small">{s.by}</td>
                <td className="small" title={s.pages.join("\n")}>{s.pages.length ? s.pages.slice(0, 4).join(", ") + (s.pages.length > 4 ? ` +${s.pages.length - 4}` : "") : "—"}</td>
                <td className="small nowrap">{s.end ? lengthText(s) : <b style={{ color: "var(--red)" }}>Live now</b>}</td>
                <td className="small">{s.endedBy ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
