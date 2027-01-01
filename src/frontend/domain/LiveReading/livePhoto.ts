// CU-18 RF-GE-07 RF-GE-09, ADR-0034 §9: a photo being read in sight, whatever its document: how it goes, «Dejar de leer», and the same
// photo asked only once.
import { signal, type Signal } from "@preact/signals";
import type { ReadingStage } from "@shared/reading/types";
import { liveStage, type LiveStage, notSent } from "./liveStage";

export type PhotoAnswer<D> = { document: D } | { failure: unknown };

// The photo being read, what it told so far and who hears it.
export interface PhotoAsked<E, D> {
  file: Blob;
  told: ReadingStage<E>[];
  hear: (stage: ReadingStage<E>) => void;
  answer: Promise<PhotoAnswer<D>>;
}

// E, a line of the document; D, what it says.
export interface LivePhoto<E, D> {
  stage: Signal<LiveStage>;
  // Which reading the screen waits for: one before it, or of a screen already left, changes nothing.
  turn: Signal<number>;
  asked: Signal<PhotoAsked<E, D> | null>;
  // «Dejar de leer», while it is read.
  stopReading: Signal<(() => void) | null>;
}

export const livePhoto = <E, D>(): LivePhoto<E, D> => ({
  stage: signal(notSent),
  turn: signal(0),
  asked: signal(null),
  stopReading: signal(null),
});

export interface LiveTry<E, D> {
  file: Blob;
  read: (file: Blob, onStage: (stage: ReadingStage<E>) => void) => Promise<D>;
  onLine?: (line: E) => void;
  onDone: (document: D) => void;
  // It broke, or the person stopped waiting for it: stopped, without why.
  onCut: (isStopped: boolean, failure?: unknown) => void;
  // It came once nobody waited for it.
  onLate: (document: D) => void;
}

// The photo, asked once: read again while it still is («Dejar de leer» and then «Reintentar»), what it told so far comes at once
// and the rest as it is told.
const ask = <E, D>(
  live: LivePhoto<E, D>,
  { file, read }: LiveTry<E, D>,
  hear: PhotoAsked<E, D>["hear"],
): Promise<PhotoAnswer<D>> => {
  const going = live.asked.value;
  if (going?.file === file) {
    going.told.forEach(hear);
    going.hear = hear;
    return going.answer;
  }
  const asked: PhotoAsked<E, D> = { file, told: [], hear, answer: Promise.resolve({ failure: null }) };
  live.asked.value = asked;
  const onStage = (stage: ReadingStage<E>): void => {
    asked.told.push(stage);
    asked.hear(stage);
  };
  asked.answer = read(file, onStage)
    .then(
      (document) => ({ document }),
      (failure: unknown) => ({ failure }),
    )
    .finally(() => {
      if (live.asked.value === asked) live.asked.value = null;
    });
  return asked.answer;
};

export const readLive = async <E, D>(live: LivePhoto<E, D>, asked: LiveTry<E, D>): Promise<void> => {
  live.turn.value += 1;
  live.stage.value = notSent;
  const turn = live.turn.value;
  live.stopReading.value = () => {
    live.turn.value += 1;
    asked.onCut(true);
  };
  const answer = await ask(live, asked, (stage) => {
    if (live.turn.value !== turn) return;
    if (stage.stage === "element") asked.onLine?.(stage.element);
    live.stage.value = liveStage(stage);
  });
  const isLate = live.turn.value !== turn;
  if ("failure" in answer) return isLate ? undefined : asked.onCut(false, answer.failure);
  return isLate ? asked.onLate(answer.document) : asked.onDone(answer.document);
};
