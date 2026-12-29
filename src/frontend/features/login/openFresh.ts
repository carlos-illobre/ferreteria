// RNF-29 (S11 NEW-22, ADR-0043 §9): code run from the browser's console lives as long as the page, so the page loads again
// whenever a person leaves and whenever one signs in: none of it is there with the next one's session. In the
// history the page takes the place of the one before, which is not there to go back to. When nothing could give the page
// (no network, and no copy of the app), it opens without loading: never the browser's error page.
import { isTopPage } from "@lib/frame/isTopPage";
import { isSessionSimulated } from "./api";
import { keptNotices } from "./keptNotices";

// What an answer from the server is waited for, without the service worker: a slow one still loads the page. Without network
// it fails at once.
const ANSWER_MS = 10_000;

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

// A reload waits for the published version as long as it takes (sw.ts); any other opening shows the one kept past a second,
// which with a bad signal may be older than the one the person signed in with (ADR-0036 §4).
const loadPublished = (path: string): void => {
  history.replaceState(null, "", path);
  location.reload();
};

export interface OpenFresh {
  // How it opens without loading.
  open?: (path: string) => void;
  // Somebody has just signed in: the network is there.
  isSigningIn?: boolean;
}

// With sample data nobody signs in (the public demo, the computer's sample phone): it opens without loading. The notices are
// kept before the wait, which one may not outlive, and after it, with the ones shown meanwhile.
const mayLoad = async (): Promise<boolean> => {
  if (isSessionSimulated || !isTopPage()) return false;
  keptNotices.keep();
  const isThere = await canLoad();
  if (isThere) keptNotices.keep();
  else keptNotices.forget();
  return isThere;
};

export const openFresh = async (path: string, how: OpenFresh = {}): Promise<void> => {
  if (!(await mayLoad())) return (how.open ?? openHere)(path);
  if (how.isSigningIn) loadPublished(path);
  else location.replace(path);
};
