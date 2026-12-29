// CU-10 RF-VE-09: how the cash says what moved in it besides the day's sales.
import { expect, it } from "vitest";
import type { DaySale, SalesDay } from "@shared/sales/types";
import { cashNotes } from "./cashNotes";
import { hasMoves } from "./hasMoves";

const none = { paid: [], givenBack: [] };
const sale = (inCash: number, voidNote: string | null): DaySale =>
  ({ total: 9000, returned: 0, inCash, voidNote, paymentMethod: "mp" }) as DaySale;

it("RF-VE-09: only the day's sales, nothing to say", () => {
  expect(cashNotes({ sales: [sale(9000, null), sale(0, "Anulada")], moves: none })).toEqual([]);
  expect(hasMoves({ moves: none } as unknown as SalesDay)).toBe(false);
});

it("RF-VE-09: what entered, what left, and what left another day", () => {
  const moves: SalesDay["moves"] = {
    paid: [
      { paymentMethod: "cash", amount: 5000 },
      { paymentMethod: "mp", amount: 7000 },
    ],
    givenBack: [{ paymentMethod: "cash", amount: 2000 }],
  };
  expect(cashNotes({ sales: [sale(9000, "Anulada el 17/12")], moves })).toEqual([
    "$ 12.000 entraron de pagos de cuentas corrientes.",
    "$ 2.000 salieron por lo que se devolvió de otros días y de cuentas corrientes.",
    "$ 9.000 se devolvieron otro día y salen de la caja de ese día.",
  ]);
  expect(hasMoves({ moves } as SalesDay)).toBe(true);
});
