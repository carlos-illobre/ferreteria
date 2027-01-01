// CU-13 RF-CO-02 RF-GE-07 RF-GE-09 RF-GE-10, ADR-0034 §9: the photo of a delivery note read in sight: its lines come one by one under
// what is there, and a cut, or «Dejar de leer», keeps them to be read again or left so.
import { readLive } from "@domain/LiveReading/livePhoto";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import type { ReadDeliveryNote } from "@shared/receive/types";
import { discardReading, readDeliveryNote } from "./api";
import type { Receive } from "./createReceive";
import { blankNote, startManual } from "./manualReceive";
import { clearNote, isWaiting, type NoteOnSheet, noteOnSheet, readLines } from "./noteSheet";

const drop = (readingId: string | null): void => {
  if (readingId) void discardReading(readingId).catch(() => undefined);
};

// RF-GE-07: what was read and not confirmed is discarded, so its photo is deleted.
export const discardNote = (receive: Receive): void => {
  drop(receive.readingId.value);
  receive.readingId.value = null;
};

const takeReading = (receive: Receive, readingId: string | null): void => {
  if (receive.readingId.value !== readingId) discardNote(receive);
  receive.readingId.value = readingId;
};

// Left, or another photo: what is still being read is not for this screen.
export const leaveNote = (receive: Receive): void => {
  receive.turn.value += 1;
  receive.photo.value = null;
  discardNote(receive);
};

// «Dejar lo leído»: what is missing is added by hand.
export const keepRead = (receive: Receive): void => {
  receive.sheet.value = "kept";
};

const start = (receive: Receive, photo: Blob): void => {
  if (!isWaiting(receive)) clearNote(receive);
  receive.photo.value = photo;
  receive.dropped.value = 0;
  receive.step.value = "reading";
};

// With no AI chosen it is not read: it is typed by hand beside the photo, which waits to be an example (RF-GE-10).
const finish = (receive: Receive, { readingId, ...read }: ReadDeliveryNote, onSheet: NoteOnSheet): void => {
  if (aiSpend.value === "notChosen") startManual(receive);
  else {
    onSheet.takeHead(read);
    onSheet.settle(read.lines);
    receive.note.value = { ...blankNote(receive), ...receive.note.value, invoice: read.invoice };
    receive.sheet.value = "read";
    receive.step.value = "verify";
  }
  takeReading(receive, readingId);
};

// Nothing read: stopped, or with something typed by hand before, the form stays to go on by hand.
const cut = (receive: Receive, isStopped: boolean): void => {
  const isSome = readLines(receive).length > 0;
  if (!isSome && !isStopped && !receive.lines.value.length) {
    receive.step.value = "failed";
    return;
  }
  receive.note.value ??= blankNote(receive);
  receive.isManual.value = !isSome;
  receive.sheet.value = "cut";
  receive.step.value = "verify";
};

// Read once nobody waited for it. Of the photo on the screen it is kept, for «Reintentar» gets this same one; of another, or of a
// note already confirmed, it is discarded.
const comeLate = (receive: Receive, photo: Blob, { readingId }: ReadDeliveryNote): void => {
  if (receive.photo.value !== photo || receive.step.value === "done") return drop(readingId);
  if (receive.step.value !== "reading") takeReading(receive, readingId);
};

export const readNotePhoto = async (receive: Receive, photo = receive.photo.value): Promise<void> => {
  if (!photo) return;
  start(receive, photo);
  const onSheet = noteOnSheet(receive, photo);
  await readLive(receive, {
    file: photo,
    read: readDeliveryNote,
    onLine: ({ line, ...head }) => {
      onSheet.takeHead(head);
      onSheet.add(line);
    },
    onDone: (read) => finish(receive, read, onSheet),
    onCut: (isStopped) => {
      onSheet.cut();
      cut(receive, isStopped);
    },
    onLate: (read) => comeLate(receive, photo, read),
  });
};

// «Sacar otra»: the lines of a note cut wait for it, to be told whether it is the same one.
export const retakeNote = (receive: Receive): void => {
  if (receive.step.value === "reading") receive.stopReading.value?.();
  if (receive.step.value !== "verify" || !isWaiting(receive)) {
    discardNote(receive);
    clearNote(receive);
  }
  receive.turn.value += 1;
  receive.step.value = "photo";
};

// «Volver a lo leído», without another photo.
export const backToNote = (receive: Receive): void => {
  receive.step.value = "verify";
};
