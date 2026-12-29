// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab closes the session of every tab of the browser (the cookie is one). The
// others hear it at once, through a channel of this build only (its base: a branch on the same site is another), and
// leave too, so none keeps showing what the person saw. S11 NEW-7: before that, the tab where they tap it asks the ones
// with something not saved to send it, and hears what is left. A browser without the channel leaves only the one tab.
import type { UnsavedAct, UnsavedItem } from "./leaving";
import { thisTab, within } from "./turns";

export interface OtherTabs {
  leave: () => void;
  // Does what the person said of one of its things, if anything, and sends what waits; what is left.
  collect: (act?: UnsavedAct) => Promise<UnsavedItem[]>;
}

export interface SignedOutElsewhere {
  // Says to the other tabs that the person left.
  tell: () => void;
  // Asks those tabs to send what they have; what is left in all of them.
  ask: (tabs: string[], act?: UnsavedAct) => Promise<UnsavedItem[]>;
  stop: () => void;
}

const LEFT = "signedOut";
type Message =
  | typeof LEFT
  | { ask: string; act: UnsavedAct | undefined }
  | { answer: string; tab: string; left: UnsavedItem[] };

// Longer than a tab waits for the network (turns.ts), so its answer arrives.
const ANSWER_MS = 7000;
const unheard = (tab: string): UnsavedItem => ({
  ...{ id: "", tab, state: "waiting" },
  text: "Guardar lo que quedó en otra pestaña",
});

export const signedOutElsewhere = (base: string, on: OtherTabs): SignedOutElsewhere => {
  if (typeof BroadcastChannel !== "function")
    return { tell: () => undefined, ask: async () => [], stop: () => undefined };
  const channel = new BroadcastChannel(`${base}|session`);
  const say = (message: Message): void => channel.postMessage(message);
  // The question asked last, and who answers it.
  let hear: ((answer: string, tab: string, left: UnsavedItem[]) => void) | null = null;
  channel.onmessage = async ({ data }: MessageEvent<Message>) => {
    if (data === LEFT) on.leave();
    else if ("ask" in data) say({ answer: data.ask, tab: thisTab, left: await on.collect(data.act) });
    else hear?.(data.answer, data.tab, data.left);
  };
  const ask = async (tabs: string[], act?: UnsavedAct): Promise<UnsavedItem[]> => {
    const question = crypto.randomUUID();
    const answers = new Map<string, UnsavedItem[]>();
    const all = new Promise<void>((resolve) => {
      hear = (answer, tab, left) => {
        if (answer !== question) return;
        answers.set(tab, left);
        if (tabs.every((one) => answers.has(one))) resolve();
      };
    });
    say({ ask: question, act });
    await within(all, ANSWER_MS);
    return [
      ...answers.values(),
      ...tabs.filter((tab) => !answers.has(tab)).map((tab) => [unheard(tab)]),
    ].flat();
  };
  return { tell: () => say(LEFT), ask, stop: () => channel.close() };
};
