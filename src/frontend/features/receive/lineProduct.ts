// CU-13 RF-CO-10 RF-CO-07 RF-CO-08: the product of a line by hand: one of those like what was read, the one chosen being right, or none
// of them. An ordered product shows once: as not arrived until a line brings it.
import { lineName, provisionalName } from "@shared/receive/lineNames";
import type { LineOption } from "@shared/receive/types";
import type { NoteRow, Receive } from "./createReceive";
import { noteRow } from "./noteRow";

const change = ({ lines }: Receive, id: number, patch: Partial<NoteRow>): void => {
  lines.value = lines.value.map((row) => (row.id === id ? { ...row, ...patch } : row));
};

// Not read, and nothing of it arrived.
const isNotArrived = (row: NoteRow, productId: string | null): boolean =>
  row.productId === productId && !row.readText && !row.quantity;

export const pickOption = (receive: Receive, id: number, option: LineOption): void => {
  const { productId, shortName, isFeminine, unitsPerPack, unit, content } = option;
  const { orderedQuantity, orderPrice, orderPriceBefore } = option;
  receive.lines.value = receive.lines.value.filter((row) => !isNotArrived(row, productId));
  const packs = { unitsPerPack, unit, content };
  const product = { productId, shortName, isFeminine, ...packs, provisionalName: null, match: null };
  change(receive, id, { ...product, orderedQuantity, orderPrice, orderPriceBefore });
};

// «Está bien».
export const confirmOption = (receive: Receive, id: number): void => change(receive, id, { match: null });

// «No es ese»: the ones like it again, and a provisional product if none is picked.
export const leaveOption = (receive: Receive, row: NoteRow): void => {
  const name = provisionalName(row.readText);
  const ordered = receive.order.value ? 0 : null;
  change(receive, row.id, {
    ...{ productId: null, provisionalName: name, ...lineName(name, null), unitsPerPack: 1, match: null },
    ...{ unit: undefined, content: undefined },
    ...{ orderedQuantity: ordered, orderPrice: null, orderPriceBefore: undefined },
  });
  const isBrought = receive.lines.value.some(({ productId }) => productId === row.productId);
  if (isBrought || !row.orderedQuantity) return;
  const notArrived = {
    ...row,
    readText: "",
    quantity: 0,
    price: row.orderPrice as number,
    match: null,
    options: [],
  };
  receive.lines.value = [...receive.lines.value, noteRow(notArrived)];
};
