// CU-13 RF-CO-02 RF-GE-07 RF-GE-09, ADR-0034 §9: what a photo says put on the delivery note of the screen, without going over what the
// person typed or picked. One note at a time: of a photo that is of another one, only its own lines stay.
import { paperOnSheet, type PaperOnSheet, type Sheet } from "@domain/LiveReading/paperOnSheet";
import { seenOnSheet } from "@domain/LiveReading/seenOnSheet";
import type { DeliveryNote, ReceivedLine, SeenNoteLine } from "@shared/receive/types";
import type { NoteLine, NoteRow, Receive } from "./createReceive";
import { blankNote } from "./manualReceive";
import { noteRow } from "./noteRow";

const sheetOf = ({ lines, seen }: Receive): Sheet<NoteLine, NoteRow> => ({ rows: lines, seen });

// Of a note cut, its lines wait for the next photo.
export const isWaiting = ({ sheet }: Receive): boolean => sheet.value === "cut" || sheet.value === "kept";

// The lines of the photo on the screen.
export const readLines = (receive: Receive): NoteRow[] => {
  const ids = new Set(seenOnSheet(sheetOf(receive)).map(({ id }) => id));
  return receive.lines.value.filter(({ id }) => ids.has(id));
};

// While the photo is read, its lines cannot be changed.
export const isLocked = ({ step, seen }: Receive, { id }: NoteRow): boolean =>
  step.value === "reading" && seen.value.some((one) => one.id === id);

export const clearNote = (receive: Receive): void => {
  receive.seen.value = [];
  receive.lines.value = [];
  receive.note.value = null;
  receive.supplier.value = "";
  receive.sheet.value = "none";
  receive.isManual.value = false;
};

type Head = Omit<SeenNoteLine, "line">;

export interface NoteOnSheet extends Pick<PaperOnSheet<ReceivedLine>, "add" | "cut"> {
  takeHead: (head: Head) => void;
  settle: (lines: ReceivedLine[]) => void;
}

const asRead = (line: ReceivedLine): NoteLine => ({ ...line, written: line.readText });
// Ordered, and not in the note.
const isMissing = ({ readText, quantity }: ReceivedLine): boolean => !readText && !quantity;

// What the person typed or picked before this photo, and the supplier read before it.
interface Before {
  supplier: string;
  number: string;
  readSupplier: string;
}

const beforeOf = ({ note, supplier, isManual }: Receive): Before => {
  const { supplier: readSupplier, number } = note.value ?? { supplier: "", number: "" };
  return {
    supplier: supplier.value === readSupplier ? "" : supplier.value,
    number: isManual.value ? number : "",
    readSupplier,
  };
};

const takeHead = (receive: Receive, typed: Before, head: Head): void => {
  const before = receive.note.value ?? blankNote(receive);
  const supplier = head.supplier || before.supplier;
  const number = [typed.number, head.number, before.number].find(Boolean) ?? "";
  receive.note.value = { ...before, ...head, supplier, number };
  receive.supplier.value = typed.supplier || supplier;
  receive.isManual.value = false;
};

// Another note: neither the supplier nor the number of the one before are of it, also if this photo did not say them.
const headOfAnother = ({ note, supplier }: Receive, head: Head): void => {
  note.value = { ...(note.value as DeliveryNote), supplier: head.supplier, number: head.number };
  supplier.value = head.supplier;
};

// Of the delivery note before this photo. Said, never in silence; what the person added by hand stays.
const dropOthers = ({ lines, seen, dropped }: Receive, photo: Blob): void => {
  const others = new Set(seen.value.filter((one) => one.photo !== photo).map(({ id }) => id));
  const left = lines.value.filter(({ id }) => !others.has(id));
  dropped.value = lines.value.length - left.length;
  lines.value = left;
  seen.value = seen.value.filter((one) => one.photo === photo);
};

const addMissing = ({ lines }: Receive, read: ReceivedLine[]): void => {
  const brought = new Set(lines.value.map(({ productId }) => productId));
  const missing = read.filter((line) => isMissing(line) && !brought.has(line.productId));
  lines.value = [...lines.value, ...missing.map(noteRow)];
};

export const noteOnSheet = (receive: Receive, photo: Blob): NoteOnSheet => {
  const before = beforeOf(receive);
  const onSheet = paperOnSheet({
    ...sheetOf(receive),
    ...{ photo, rowOf: noteRow, inPlaceOf: (row, { id }) => ({ ...row, id }) },
  });
  const isOtherSupplier = (): boolean =>
    before.readSupplier !== "" && receive.note.value?.supplier !== before.readSupplier;
  // The last said by this photo; with a line there is always one.
  const said: Head[] = [];
  const turnAnother = (): void => {
    dropOthers(receive, photo);
    said.slice(-1).forEach((head) => headOfAnother(receive, head));
  };
  return {
    takeHead: (head) => {
      said.push(head);
      takeHead(receive, before, head);
    },
    add: (line) => onSheet.add(asRead(line)),
    cut: () => {
      onSheet.cut();
      if (isOtherSupplier()) turnAnother();
    },
    settle: (read) => {
      const isAnother = onSheet.settle(read.filter((line) => !isMissing(line)).map(asRead));
      if (isAnother || isOtherSupplier()) turnAnother();
      addMissing(receive, read);
    },
  };
};
