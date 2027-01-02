// CU-13 CU-18 RF-GE-08 RF-GE-09
import type { DeliveryNote } from "@shared/receive/types";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import type { Product } from "@shared/sell/types";
import type { NoteRow, Receive } from "./createReceive";
import { noteRow } from "./noteRow";

export const blankNote = ({ data }: Receive): DeliveryNote => ({
  supplier: "",
  number: "",
  date: data.today,
  takenAt: "",
  lines: [],
  invoice: null,
});

// «Cargar a mano»: the same check with nothing read; the supplier is picked and the lines are found.
export const startManual = (receive: Receive): void => {
  receive.note.value = blankNote(receive);
  receive.lines.value = [];
  receive.seen.value = [];
  receive.sheet.value = "none";
  receive.supplier.value = "";
  receive.isManual.value = true;
  receive.step.value = "verify";
};

const lineOf = (product: Product): NoteRow =>
  noteRow({
    productId: product.id,
    readText: "",
    provisionalName: null,
    shortName: product.name,
    isFeminine: false,
    quantity: 1,
    unitsPerPack: 1,
    ...(product.content === undefined ? {} : { unit: product.unit, content: product.content }),
    price: listedPriceOf(product),
    orderedQuantity: null,
    orderPrice: null,
    ...{ match: null, options: [] },
  });

// A product found by hand: a new line with one, or one more of a line it already has.
export const addManualLine = (receive: Receive, product: Product): void => {
  const lines = receive.lines.value;
  const has = lines.some(({ productId }) => productId === product.id);
  receive.lines.value = has
    ? lines.map((line) => (line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line))
    : [...lines, lineOf(product)];
};

export const setManualNumber = (receive: Receive, number: string): void => {
  const note = receive.note.value;
  if (note) receive.note.value = { ...note, number };
};
