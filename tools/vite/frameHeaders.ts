// ADR-0036 §6 (S11 NEW-21): the headers index.html has when it comes from the service worker instead of the site: the
// ones of deploy/site.caddy that a page keeps, the same texts (serviceWorker.test.ts). They are not taken from the kept
// answer, which whoever sits at the browser can rewrite.
export const frameHeaders = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Permissions-Policy":
    "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), serial=(), hid=(), midi=(), display-capture=(), browsing-topics=()",
};
