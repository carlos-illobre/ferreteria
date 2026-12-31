// RF-RS-70 ADR-0063: what the address says after its «#», which no browser sends to a server: the code of the counter's QR, or the token of a receipt's link. It leaves the address and
// the history at once, so it is neither shared, nor photographed, nor left on a borrowed phone; loaded again, the page asks to open the mail's link again.
import { phoneLink } from "@shared/payslips/phoneLink";

export type AskedPage = { kind: "link"; code: string } | { kind: "open"; token: string } | null;

const read = (hash: string): AskedPage => {
  const said = hash.replace(/^#/, "");
  if (said.startsWith(phoneLink.mark)) return { kind: "link", code: said.slice(phoneLink.mark.length) };
  return said ? { kind: "open", token: said } : null;
};

export const pageAddress = {
  take: (): AskedPage => {
    const asked = read(location.hash);
    if (asked) history.replaceState(null, "", location.pathname);
    return asked;
  },
};
