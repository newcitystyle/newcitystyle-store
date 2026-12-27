/** V292 loopback-browser origin compatibility.
 * Authentication and business validation remain in calling routes.
 * This deliberately never enables a remote/public HTTPS host.
 */
export function ncsV290TrustedDesktopWriteOrigin(request: Request): boolean {
  if (process.env.NCS_LOCAL_DESKTOP_MODE !== "1") return false;
  let url: URL;
  try { url = new URL(request.url); } catch { return false; }
  const localHost = (host: string | null | undefined): boolean =>
    !!host && /^(?:127\.0\.0\.1|localhost):32145$/i.test(host);
  const incomingHost = request.headers.get("host") ?? "";
  // Some Next.js/desktop bridges normalize request.url to a forwarded hostname.
  // Browser Host is the relevant local listener; never trust forwarded-host as proof.
  if (!localHost(incomingHost) && !(url.protocol === "http:" && localHost(url.host))) return false;
  const allowed = new Set(["http://127.0.0.1:32145", "http://localhost:32145"]);
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (origin === "null") return false;
  // A supplied Origin must match the actual loopback Host, not just any loopback site.
  if (origin) {
    if (!allowed.has(origin)) return false;
    if (localHost(incomingHost) && origin !== `http://${incomingHost.toLowerCase()}`) return false;
    if (fetchSite && fetchSite !== "same-origin") return false;
  } else {
    // Origin-less requests require an actual browser-supplied same-origin signal.
    if (fetchSite !== "same-origin") return false;
  }
  if (referer) {
    try {
      const ref = new URL(referer);
      if (!allowed.has(ref.origin)) return false;
      if (origin && ref.origin !== origin) return false;
      if (!origin && localHost(incomingHost) && ref.origin !== `http://${incomingHost.toLowerCase()}`) return false;
    } catch { return false; }
  }
  return true;
}
