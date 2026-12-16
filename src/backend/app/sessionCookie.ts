// The session cookie's name (ADR-0043 §4): the __Host- prefix makes the browser refuse it unless it is Secure,
// set by this host and for every path, so no subdomain can plant or read it.
export const sessionCookie = "__Host-session";
