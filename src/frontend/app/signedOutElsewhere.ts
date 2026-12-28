// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab closes the session of every tab of the browser (the cookie is one). The
// others hear it at once, through a channel of this build only (its base: a branch on the same site is another), and
// leave too, so none keeps showing what the person saw. S11 NEW-7: each says back what it could not save, for the tab where
// the person is to tell them. A browser without the channel leaves only the one tab.
export interface OtherTabs {
  leave: () => void;
  // What another tab could not save, as its notices say it.
  unsaved: (texts: string[]) => void;
}

export interface SignedOutElsewhere {
  // Says to the other tabs that the person left.
  tell: () => void;
  tellUnsaved: (texts: string[]) => void;
  stop: () => void;
}

const LEFT = "signedOut";

export const signedOutElsewhere = (base: string, on: OtherTabs): SignedOutElsewhere => {
  if (typeof BroadcastChannel !== "function")
    return { tell: () => undefined, tellUnsaved: () => undefined, stop: () => undefined };
  const channel = new BroadcastChannel(`${base}|session`);
  channel.onmessage = ({ data }: MessageEvent<typeof LEFT | string[]>) =>
    data === LEFT ? on.leave() : on.unsaved(data as string[]);
  return {
    tell: () => channel.postMessage(LEFT),
    tellUnsaved: (texts) => {
      if (texts.length > 0) channel.postMessage(texts);
    },
    stop: () => channel.close(),
  };
};
