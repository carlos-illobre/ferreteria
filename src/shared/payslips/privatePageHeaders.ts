// RF-RS-70 ADR-0063: the headers of the page that opens a receipt and of every answer to it. No copy anywhere, in no search, inside no other page, and its address goes nowhere. It loads
// only its own files: blob: is the sheet, drawn on the phone. HTTPS is the web server's in front, which sends plain HTTP there; Strict-Transport-Security, siteAnswer's.
export const privatePageHeaders = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
} as const;
