// RF-SC-12 RF-SC-36 (CU-25): what the list says of each sale, and of what nobody can read.
import { expect, it } from "vitest";
import type { KeptSale } from "./keptHere";
import { keptListTexts } from "./keptListTexts";
import { unreadableTexts } from "./unreadableTexts";

const sale: KeptSale = {
  ...{ id: "1", at: "2026-12-16T14:14:00.000Z", products: 5 },
  ...{ paymentMethod: "debit", total: 64_000 },
};
const rest = { others: 0, leftBehind: 0 };

it("RF-SC-12: its time, what it has, how it was paid", () => {
  expect(keptListTexts.name(sale)).toBe("Venta de las 11:14");
  expect(keptListTexts.detail(sale)).toBe("5 productos · Débito");
});

it("how many and for how much; and the ones nobody can read", () => {
  const two = [sale, { ...sale, total: 25_000 }];
  expect(keptListTexts.subtitle({ ...rest, sales: two, unreadable: [] })).toBe("2 ventas · $ 89.000");
  expect(keptListTexts.subtitle({ ...rest, sales: [], unreadable: [1] })).toBe("1 no se puede leer");
  expect(keptListTexts.subtitle({ ...rest, sales: [sale], unreadable: [1, 2] })).toBe(
    "1 venta · $ 64.000 · 2 no se pueden leer",
  );
});

it("RF-SC-36: of one and of several", () => {
  expect(unreadableTexts(1).ask).toBe("¿Sacar la venta que no se puede leer?");
  expect(unreadableTexts(2).ask).toBe("¿Sacar las 2 ventas que no se pueden leer?");
  expect(unreadableTexts(3).title).toBe("Hay 3 ventas que no se pueden leer");
});
