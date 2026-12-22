// The module's cookie names (ADR-0043 §4): the __Host- prefix makes the browser refuse them unless they are Secure,
// set by this host and for every path, so no subdomain can plant or read them.

// The session's token (ADR-0031 §2).
export const sessionCookie = "__Host-session";

// What the return from Google must match when signing in (RF-US-01, ADR-0031 §1).
export const googleCookie = "__Host-google";

// What the return from Google must match when confirming a session (RF-US-29, ADR-0047 §8).
export const googleConfirmCookie = "__Host-googleConfirm";
