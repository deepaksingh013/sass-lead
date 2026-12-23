/** support session cookie — plain helpers, safe on the server */
export const IMP_COOKIE = "lp_imp";
/** the cookie value: "<clientId>.<sessionId>" */
export const impCookie = (clientId: string, sessionId: string) => `${encodeURIComponent(clientId)}.${encodeURIComponent(sessionId)}`;
export function parseImp(v: string | undefined): { clientId: string; sessionId: string } | null {
  if (!v) return null;
  const [a, b] = v.split(".");
  return a && b ? { clientId: decodeURIComponent(a), sessionId: decodeURIComponent(b) } : null;
}
