// CU-13 CU-18 RF-GE-08 RF-GE-09
import type { ReceivedLine } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import type { Receive } from "./createReceive";

// «Cargar a mano»: the same check with nothing read; the supplier is picked and the lines are found.
export const startManual = (receive: Receive): void => {
  receive.note.value = {
    supplier: "",
    number: "",
    date: receive.data.today,
    takenAt: "",
    lines: [],
    invoice: null,
  };
  receive.lines.value = [];
  receive.supplier.value = "";
  receive.isManual.value = true;
  receive.step.value = "verify";
};

const lineOf = (product: Product): ReceivedLine => ({
  productId: product.id,
  readText: "",
  provisionalName: null,
  shortName: product.name,
  isFeminine: false,
  quantity: 1,
  unitsPerPack: 1,
  price: product.listPrice,
  orderedQuantity: null,
  orderPrice: null,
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
