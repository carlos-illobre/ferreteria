// RF-GE-05 CU-01 (S11 NEW-7): «Salir» first sends, in every tab, what waits for its «Deshacer» and what is on its way. If
// something is not saved it asks, one by one: send it again, discard it, stay, or leave without it, knowing it is lost;
// with nothing left it leaves by itself. What had failed is never sent on its own: the person may have done it again by
// hand (S11 NEW-18). Nothing is kept on the device. The window (frame/UnsavedLayer) draws `leaving`.
import { signal } from "@preact/signals";
import type { Unsaved } from "@modules/ui-kit/client/ui/Toast/waitingSends";

// Something not saved, and the tab that has it.
export interface UnsavedItem extends Unsaved {
  tab: string;
}

// What the person says of one of them, for the tab that has it.
export interface UnsavedAct {
  id: string;
  tab: string;
  isRetry: boolean;
}

// Does that, if anything, sends what waits and answers what is left, once something changed or it took too long.
export type Collect = (act?: UnsavedAct) => Promise<UnsavedItem[]>;

export interface Leaving {
  // Empty while it is sent for the first time.
  items: UnsavedItem[];
  // The ones sent again from here, by id.
  retried: ReadonlySet<string>;
}

export const leaving = signal<Leaving | null>(null);

// Saved in less than this, nobody notices a wait.
const NOTICE_MS = 400;

// The «Salir» being answered.
interface Question {
  collect: Collect;
  decide: (isLeaving: boolean) => void;
  // The last time it was asked: an answer to one before says something old.
  round: number;
}
let asked: Question | null = null;

// Closes the window: they leave, or stay.
const end = (isLeaving: boolean): void => {
  leaving.value = null;
  asked?.decide(isLeaving);
  asked = null;
};

const isWaiting = ({ state }: UnsavedItem): boolean => state === "waiting";

const show = (items: UnsavedItem[], act?: UnsavedAct): void => {
  const retried = new Set(leaving.value?.retried);
  if (act?.isRetry) retried.add(act.id);
  leaving.value = { items, retried };
};

// While something is on its way it asks again: each answer comes once it changed, or after the wait of turns.ts.
const refresh = async (question: Question, act?: UnsavedAct): Promise<void> => {
  const round = ++question.round;
  const items = await question.collect(act);
  if (asked !== question || question.round !== round) return;
  if (items.length === 0) return end(true);
  show(items);
  if (items.some(isWaiting)) await refresh(question);
};

// Whether they leave. Tapped again while it asks, it is the same «Salir».
export const askToLeave = async (collect: Collect): Promise<boolean> => {
  if (asked) return false;
  const timer = setTimeout(() => {
    if (!leaving.value) show([]);
  }, NOTICE_MS);
  return new Promise((resolve) => {
    asked = {
      collect,
      round: 0,
      decide: (isLeaving) => {
        clearTimeout(timer);
        resolve(isLeaving);
      },
    };
    void refresh(asked);
  });
};

const act = (item: UnsavedItem, isRetry: boolean): void => {
  if (!asked || !leaving.value) return;
  const { items } = leaving.value;
  const said = { id: item.id, tab: item.tab, isRetry };
  // At once on the screen, before its tab answers.
  show(
    isRetry
      ? items.map((one) => (one === item ? { ...one, state: "waiting" } : one))
      : items.filter((one) => one !== item),
    said,
  );
  void refresh(asked, said);
};
export const retryItem = (item: UnsavedItem): void => act(item, true);
export const discardItem = (item: UnsavedItem): void => act(item, false);
export const stay = (): void => end(false);
export const leaveWithout = (): void => end(true);
