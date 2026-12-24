// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab closes the session of every tab of the browser (the cookie is one). The
// others hear it at once, through a channel of this build only (its base: a branch on the same site is another), and
// leave too, so none keeps showing what the person saw. A browser without the channel leaves only the one tab.
export interface SignedOutElsewhere {
  // Says to the other tabs that the person left.
  tell: () => void;
  stop: () => void;
}

export const signedOutElsewhere = (base: string, leave: () => void): SignedOutElsewhere => {
  if (typeof BroadcastChannel !== "function") return { tell: () => undefined, stop: () => undefined };
  const channel = new BroadcastChannel(`${base}|session`);
  channel.onmessage = leave;
  return { tell: () => channel.postMessage("signedOut"), stop: () => channel.close() };
};
