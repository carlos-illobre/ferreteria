// RNF-29 (S11 NEW-22, ADR-0043 §9): code run from the browser's console lives as long as the page, so the page loads again
// whenever a person leaves and whenever one signs in: none of it is there with the next one's session. In the
// history the page takes the place of the one before, which is not there to go back to. When nothing could give the page
// (no network, and no copy of the app), it opens without loading: never the browser's error page.
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { isTopPage } from "@lib/frame/isTopPage";
import { isSessionSimulated } from "./api";
import { keptNotices } from "./keptNotices";

// What an answer from the server is waited for, without the service worker: a slow one still loads the page. Without network
// it fails at once.
const ANSWER_MS = 10_000;

// The service worker opens the app also without network (ADR-0036). On a first visit it may still be keeping it: it is waited
// for, since a page only the network gives may still fail to come after the check (S11 R-3).
const isKept = async (): Promise<boolean> => {
  const worker = navigator.serviceWorker;
  const registration = await worker?.getRegistration();
  if (!registration) return false;
  if (!registration.active) await within(worker.ready);
  return Boolean(registration.active);
};

const within = (done: Promise<unknown>): Promise<unknown> =>
  Promise.race([done, new Promise((resolve) => setTimeout(resolve, ANSWER_MS))]);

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

// Whether another page is on its way: this one is only there until it comes, seconds with a bad signal.
export const openFresh = async (path: string, how: OpenFresh = {}): Promise<boolean> => {
  if (!(await mayLoad())) {
    (how.open ?? openHere)(path);
    return false;
  }
  // RF-SC-21: the half of the key on the disk goes before the page does, or a tab the browser puts back would open with it.
  await offlineDevice.settled();
  if (how.isSigningIn) loadPublished(path);
  else location.replace(path);
  return true;
};
