// ADR-0068 §1, ADR-0043 §3: the security headers of every answer of the site, the one place that says them. The server sends them
// (app/siteAnswer.ts) whatever web server is in front, and the service worker on the page it keeps (ADR-0036 §6). An answer with
// stricter ones of its own keeps them (privatePageHeaders). Strict-Transport-Security goes apart: only over HTTPS.
export const siteHeaders = {
  // wasm-unsafe-eval: the barcode reader on Windows (ADR-0035). Nothing inline: scripts and styles come from the site alone. Framed
  // only by itself: the computer's Ingreso shows the app on a phone (CU-01). A form only goes to the site (S6 DEP-1): the app has
  // none, and signing in with Google is a navigation.
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  // The camera and the microphone (searching by voice, ADR-0066) for the site; passkeys keep their default (the site); the rest off.
  "Permissions-Policy":
    "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), serial=(), hid=(), midi=(), display-capture=(), browsing-topics=()",
} as const;
