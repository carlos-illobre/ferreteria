// ADR-0049 §3.1 RF-CF-16 (S3 PAN-5): leaving the page (to Google, to confirm who acts) or hiding it (it may stay in
// the back-forward cache, with its memory) closes the load window first, so the key typed goes with it. Back from
// Google, the window opens again empty (secretsReady). Returns what stops listening.
const LEAVING = ["beforeunload", "pagehide"] as const;

export const closeOnLeave = (page: EventTarget, close: () => void): (() => void) => {
  LEAVING.forEach((name) => page.addEventListener(name, close));
  return () => LEAVING.forEach((name) => page.removeEventListener(name, close));
};
