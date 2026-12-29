// CU-25 (RF-VE-09): how the closed cash says what arrived after it.
import { expect, it } from "vitest";
import type { PaymentMethodId } from "@shared/sell/types";
import { lateText } from "./lateText";

const said = (count: number, ...amounts: [PaymentMethodId, number][]): string =>
  lateText({ count, amounts: amounts.map(([paymentMethod, amount]) => ({ paymentMethod, amount })) });

it("one, or several with the same payment method", () => {
  expect(said(1, ["cash", 8000])).toBe("Llegó después 1 venta por $ 8.000 en efectivo.");
  expect(said(2, ["mp", 18_000])).toBe("Llegaron después 2 ventas por $ 18.000 en Mercado Pago.");
});

it("with several, how much of each", () => {
  expect(said(3, ["cash", 8000], ["mp", 10_000])).toBe(
    "Llegaron después 3 ventas por $ 18.000: $ 8.000 en efectivo y $ 10.000 en Mercado Pago.",
  );
  expect(said(3, ["cash", 1000], ["mp", 2000], ["debit", 3000])).toBe(
    "Llegaron después 3 ventas por $ 6.000: $ 1.000 en efectivo, $ 2.000 en Mercado Pago y $ 3.000 en débito.",
  );
});

it("all of it given back: only that it arrived", () => {
  expect(said(1)).toBe("Llegó después 1 venta por $ 0.");
});
