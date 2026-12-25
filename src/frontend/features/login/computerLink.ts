// RF-US-02 (ADR-0031 §4): what the computer's QR says: a link to Ingreso with the code's public id after the «#», so any
// camera opens it and no server nor proxy ever has it (a fragment is not sent). Alone it opens nothing: the computer
// keeps the secret, and the phone's fingerprint is still to come. Only a link of this same site is a code: another
// site's, or any other QR, is not.
const KEY = "#qr=";
const CODE = /^[\w-]{22}$/;

const codeIn = (hash: string): string | null => {
  const code = hash.startsWith(KEY) ? hash.slice(KEY.length) : "";
  return CODE.test(code) ? code : null;
};

const home = (): URL => new URL(import.meta.env.BASE_URL, location.origin);

export const computerLink = {
  of: (code: string): string => `${home().href}${KEY}${code}`,
  // The code of what a camera read; null if it is not one of ours.
  read: (text: string): string | null => {
    const prefix = home().href;
    return text.startsWith(prefix) ? codeIn(text.slice(prefix.length)) : null;
  },
  // The code this page was opened with, once: it leaves the address (and the history) at once.
  take: (): string | null => {
    if (!location.hash.startsWith(KEY)) return null;
    const code = codeIn(location.hash);
    history.replaceState(history.state, "", location.pathname + location.search);
    return code;
  },
};
