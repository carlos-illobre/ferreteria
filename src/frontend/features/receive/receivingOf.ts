// CU-13 step 4, RF-CO-04, RF-GE-07, ADR-0024: what confirming sends: the supplier, the delivery note's number and
// day, its lines as corrected, the invoice that came with it and the reading it came from, saying whether the
// user changed what was read (the supplier or a quantity).
import type { DeliveryNote, SaveReceiving } from "@shared/receive/types";
import type { Receive } from "./createReceive";

// Each line of the photo with its quantity, and no other that brings something.
const isSameAsRead = ({ supplier, note, lines, seen }: Receive): boolean => {
  const read = new Map(seen.value.map(({ id, line }) => [id, line.quantity]));
  return (
    supplier.value === note.value?.supplier &&
    lines.value.every(({ id, quantity }) => quantity === (read.get(id) ?? 0))
  );
};

export const receivingOf = (receive: Receive): SaveReceiving => {
  const note = receive.note.value as DeliveryNote;
  const [supplier, lines, readingId] = [receive.supplier.value, receive.lines.value, receive.readingId.value];
  return {
    supplier,
    number: note.number,
    date: note.date,
    lines: lines.map(({ productId, readText, provisionalName, quantity, price }) => ({
      ...{ productId, readText, provisionalName, quantity, price },
    })),
    invoice: note.invoice,
    reading: readingId ? { readingId, isCorrected: !isSameAsRead(receive) } : null,
  };
};
