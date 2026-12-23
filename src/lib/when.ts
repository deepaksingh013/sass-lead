/**
 * Date / time text written by hand (not with Intl), so the server and the browser print exactly the same
 * characters. Intl puts different spaces before "AM" in Node and in Chrome, which breaks hydration.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "9:20 AM" */
export const clockText = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
/** "21 Dec" */
export const dayText = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
/** "21 Dec, 9:20 AM" */
export const dateTimeText = (iso: string) => { const d = new Date(iso); return `${dayText(d)}, ${clockText(d)}`; };
/** "Today, 3:10 PM" · "Yesterday, 9:20 AM" · "21 Dec, 10:05 AM" */
export function whenText(iso: string) {
  const d = new Date(iso), n = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(n) - day(d)) / 864e5);
  return diff === 0 ? `Today, ${clockText(d)}` : diff === 1 ? `Yesterday, ${clockText(d)}` : `${dayText(d)}, ${clockText(d)}`;
}
