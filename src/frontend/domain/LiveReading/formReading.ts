// CU-15 RF-CO-04 RF-RE-03 RF-GE-07 RF-GE-09, ADR-0034 §9: a photo that fills a form (an invoice, a receipt): how it goes, and its reading, kept
// until the form is saved or left. What fills the form, and what the person typed meanwhile, is the form's.
import { signal, type Signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import type { ReadingStage } from "@shared/reading/types";
import { livePhoto, type LivePhoto, readLive } from "./livePhoto";

// failed: it was not read; cut: it broke once it had begun; stopped: «Dejar de leer».
export type FormStep = "none" | "reading" | "read" | "failed" | "cut" | "stopped";

interface Read {
  readingId: string | null;
}

export interface FormReadingSetup<F extends Blob, D extends Read> {
  read: (photo: F, onStage: (stage: ReadingStage<never>) => void) => Promise<D>;
  discard: (readingId: string) => Promise<void>;
  onRead: (document: D) => void;
}

export interface FormReading<F extends Blob, D extends Read> extends Pick<LivePhoto<never, D>, "stage"> {
  step: Signal<FormStep>;
  photo: Signal<F | null>;
  // The one that filled the form.
  document: Signal<D | null>;
  // Another photo; without one, the same again («Reintentar»), which is not paid twice.
  read: (photo?: F) => Promise<void>;
  stop: () => void;
  // The photo taken out, or the form left: saved, its reading goes with it.
  leave: (isSaved?: boolean) => void;
}

const stepOf = (failure: unknown): FormStep =>
  failure instanceof HttpError && failure.code === "reading_incomplete" ? "cut" : "failed";

// Each reading not saved, by its id: «Reintentar» gets the same one again.
const unsavedReadings = (discard: (readingId: string) => Promise<void>) => {
  const ids = new Set<string>();
  const drop = (id: string | null): void => {
    if (id) void discard(id).catch(() => undefined);
  };
  return {
    drop,
    keep: (id: string | null): void => void (id && ids.add(id)),
    // All but the one that was saved.
    dropAll: (saved: string | null = null): void => {
      ids.forEach((id) => id !== saved && drop(id));
      ids.clear();
    },
  };
};

export const formReading = <F extends Blob, D extends Read>(
  setup: FormReadingSetup<F, D>,
): FormReading<F, D> => {
  const live = livePhoto<never, D>();
  const [step, photo, document] = [signal<FormStep>("none"), signal<F | null>(null), signal<D | null>(null)];
  const unsaved = unsavedReadings(setup.discard);

  const leave = (isSaved = false): void => {
    unsaved.dropAll(isSaved ? document.value?.readingId : null);
    live.turn.value += 1;
    [photo.value, document.value, step.value] = [null, null, "none"];
  };
  const onDone = (done: D): void => {
    unsaved.keep(done.readingId);
    document.value = done;
    step.value = "read";
    setup.onRead(done);
  };
  const read = async (given?: F): Promise<void> => {
    if (given && given !== photo.value) leave();
    const file = given ?? photo.value;
    if (!file) return;
    photo.value = file;
    step.value = "reading";
    await readLive(live, {
      file,
      read: (_, onStage) => setup.read(file, onStage),
      onDone,
      onCut: (isStopped, failure) => (step.value = isStopped ? "stopped" : stepOf(failure)),
      onLate: ({ readingId }) => (photo.value === file ? unsaved.keep(readingId) : unsaved.drop(readingId)),
    });
  };
  return { stage: live.stage, step, photo, document, read, stop: () => live.stopReading.value?.(), leave };
};
