// RF-SC-14, RF-SC-34 (CU-25): what happened with what was sent, to say it once however many asked for that sending. A sale made
// with internet goes by itself and says nothing; one that waited does: through a cut, or since before this page opened.
import { signal } from "@preact/signals";
import type { Sent } from "@modules/offline-queue/client/createSender";
import { shopTime } from "@shared/shopHours/shopTime";
import type { OfflineSaleDone } from "@shared/sell/types";

export interface Told {
  sales: number;
  total: number;
  // How many wait for a person in Anomalías.
  review: number;
  // After a cut on this page.
  isBack: boolean;
  // The day they were made, when it is the same one.
  day: string | null;
}

// Which one is going, of how many; isBack: after a cut on this page.
export interface Sending {
  at: number;
  of: number;
  isBack: boolean;
}
const sending = signal<Sending | null>(null);
const told = signal<Told | null>(null);
const hasOthers = signal(false);
// What the server does not take for now, for a reason that is not whose it is.
const isRefused = signal(false);

// By its number: the same one, answered twice, is one.
const recorded = new Map<string, OfflineSaleDone>();
let review = 0;
let isOwed = false;
let isBack = false;
let last: Sent | null = null;

// An undone one answers nothing.
const isDone = (answer: unknown): answer is OfflineSaleDone =>
  typeof (answer as Partial<OfflineSaleDone> | null)?.saleId === "string";

const dayOf = (sales: OfflineSaleDone[]): string | null => {
  const days = new Set(sales.map(({ doneAt }) => shopTime.dayOf(new Date(doneAt))));
  return days.size === 1 ? ([...days][0] as string) : null;
};

// hasMore: what is still to go is owed too.
const tell = (hasMore: boolean): void => {
  const sales = isOwed ? [...recorded.values()] : [];
  if (sales.length + review > 0)
    told.value = {
      ...{ sales: sales.length, total: sales.reduce((sum, { total }) => sum + total, 0) },
      ...{ review, isBack, day: dayOf(sales) },
    };
  recorded.clear();
  [review, isOwed, isBack] = [0, isOwed && hasMore, isBack && hasMore];
};

export const offlineNews = {
  ...{ sending, told, hasOthers, isRefused },
  // Something waits, since before or kept in a cut: what happens with it is to be said.
  owe: (isInCut = false): void => {
    isOwed = true;
    isBack ||= isInCut;
  },
  // One is on its way; total: with it, how many of the round.
  goes: (at: number, of: number): void => {
    if (isOwed) sending.value = { at: Math.min(at, of), of, isBack };
  },
  // A round that ended.
  heard: (sent: Sent): void => {
    if (sent === last) return;
    last = sent;
    sending.value = null;
    for (const done of sent.recorded.filter(isDone)) recorded.set(done.saleId, done);
    review += sent.review.length;
    // The rest is still to go.
    if (sent.isCut) return void (isOwed = isBack = true);
    [hasOthers.value, isRefused.value] = [sent.hasOthers, sent.isRefused];
    tell(sent.hasMore);
  },
  seen: (): void => void (told.value = null),
  // Whoever was in left: nothing of theirs stays in sight.
  forget: (): void => {
    recorded.clear();
    [review, isOwed, isBack] = [0, false, false];
    [sending.value, told.value, hasOthers.value, isRefused.value] = [null, null, false, false];
  },
};
