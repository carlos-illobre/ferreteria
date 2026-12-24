// RF-AN-07: where a screen sends its uncaught errors: the screens post there, the audit skips it (it is no action of the
// person) and an expired session is never asked again for it.
export const screenErrorPath = "/api/anomalies/screenError";
