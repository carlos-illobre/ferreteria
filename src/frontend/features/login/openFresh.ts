// RNF-29 (S11 NEW-22, ADR-0043 §9): code run from the browser's console lives as long as the page, so the page loads again
// whenever a person leaves and whenever one signs in: none of it is there with the next one's session. In the
// history the page takes the place of the one before, which is not there to go back to. When nothing could give the page
// (no network, and no copy of the app), it opens without loading: never the browser's error page.
import { isTopPage } from "@lib/frame/isTopPage";
import { isSessionSimulated } from "./api";
import { keptNotices } from "./keptNotices";

// What an answer from the server is waited for, without the service worker.
const ANSWER_MS = 3000;

// The service worker opens the app also without network (ADR-0036).
const isKept = async (): Promise<boolean> =>
  Boolean((await navigator.serviceWorker?.getRegistration())?.active);

const isServed = async (): Promise<boolean> => {
  const signal = AbortSignal.timeout(ANSWER_MS);
  return (await fetch(import.meta.env.BASE_URL, { method: "HEAD", cache: "no-store", signal })).ok;
};

const canLoad = async (): Promise<boolean> => {
  try {
    return (await isKept()) || (await isServed());
  } catch {
    return false;
  }
};

// The router follows the address on popstate (preact-iso).
const openHere = (path: string): void => {
  history.replaceState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
};

// With sample data nobody signs in (the public demo, the computer's sample phone): it opens without loading.
export const openFresh = async (path: string, open: (path: string) => void = openHere): Promise<void> => {
  if (isSessionSimulated || !isTopPage()) return open(path);
  // Before the wait, which a notice may not outlive, and after it, with the ones shown meanwhile.
  keptNotices.keep();
  if (!(await canLoad())) {
    keptNotices.forget();
    return open(path);
  }
  keptNotices.keep();
  location.replace(path);
};
