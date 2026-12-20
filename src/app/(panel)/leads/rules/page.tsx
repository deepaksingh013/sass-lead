import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";

const RULES: [string, string[]][] = [
  ["Selecting", ["Tick a row = select it; header box = select this page (25)", "Banner then offers “Select all 4,402 matching this filter” — sent as a filter, not 4,402 ids", "Selection survives page change; clears after an action or a filter change", "Bulk bar appears only when something is selected"]],
  ["Assign", ["Single: click the owner name or ⋯ → Assign → picker; saves in place", "Many: Assign in bulk bar (or Assign leads → By number) → pick one person → all chosen leads go to them", "Any status can be assigned, including closed (if role allows)", "Same owner = skipped; users on leave can't be picked; preview before saving"]],
  ["Transfer to campaign", ["Leads can come from different campaigns at once", "Same number already in destination → skipped (no double copy)", "Choose status: keep / New / pick; owner: keep / unassigned / pick users", "Calls, recordings, transcripts, remarks always move with the lead"]],
  ["Transcript", ["“📝 Transcript” opens a side panel — table stays, ↑ ↓ moves to next lead", "Lists every call with a recording; newest first; play at 1x / 1.5x", "Hinglish / English toggle; search inside the call; summary tab", "Shown only to roles allowed to listen; each open is logged"]],
  ["Permissions", ["Agents see only their own leads and no bulk actions", "Team leaders: their team; Managers / Admin: all (or by branch)", "Buttons a role can't use are hidden, not greyed", "Every assign / transfer is written to lead history and audit log"]],
  ["After every action", ["Toast with result: done, skipped (with reason), Undo for 24 h", "Changed rows highlighted for a few seconds", "Status tab counts refresh", "Large jobs (> 500 leads) run in the background with a progress bar"]],
];
const APIS: [string, string, string][] = [
  ["GET", "/leads", "Table: ?campaign_id&status_id&owner_id&from&to&q&page&limit — rows include campaign, owner, recordings_count, has_transcript"],
  ["GET", "/leads/status-counts", "Numbers on the status tabs for the same filters"],
  ["POST", "/leads/:id/assign", "Single assign {to_user_id | null, keep_status, move_followups}"],
  ["POST", "/leads/bulk/assign/preview", "{lead_ids | filter + count, user_id} → how many will move, skipped"],
  ["POST", "/leads/bulk/assign", "Same body → job id; returns counts + undo token"],
  ["GET", "/leads/:id/recordings", "Calls with signed audio URL, duration, agent, transcript_ready"],
  ["GET", "/calls/:id/transcript", "?kind=original|english — segments with speaker & time"],
  ["POST", "/leads/bulk/transfer/preview", "{lead_ids | filter, to_campaign_id, status_mode, owner_mode, include_duplicates}"],
  ["POST", "/leads/bulk/transfer", "Same body → moves, returns moved / skipped + transfer_id"],
  ["POST", "/leads/undo/:token", "Reverts an assign / transfer / status change within 24 hours"],
];

export default function Rules() {
  return (
    <Page title="All Leads — how the table behaves" crumb="Acme Realty / Leads / Rules & APIs">
      <div className="grid g3">
        {RULES.map(([t, items]) => (
          <Card key={t} title={t}>
            <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>{items.map((i) => <li key={i}>{i}</li>)}</ul>
          </Card>
        ))}
      </div>
      <div className="card flush">
        <table className="tbl">
          <thead><tr><th>Method</th><th>API</th><th>Used for</th></tr></thead>
          <tbody>{APIS.map(([m, p, u]) => <tr key={p}><td><Badge tone={m === "GET" ? "green" : "blue"}>{m}</Badge></td><td className="mono">{p}</td><td className="small">{u}</td></tr>)}</tbody>
        </table>
      </div>
    </Page>
  );
}
