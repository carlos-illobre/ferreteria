// Cases of what a paper sale lacks before it can be saved (RF-VE-04, RF-VE-05).
import { describe, expect, it } from "vitest";
import type { Customer, PaymentMethodId } from "../sell/types";
import { paperSaleProblems } from "./paperSaleProblems";

const customer = (canUseAccount: boolean): Customer => ({
  id: "c",
  name: "Obras Sur",
  invoiceType: "B",
  canUseAccount,
  debt: null,
});
const check = (
  written: { product: string; price: number; quantity?: number; isPicked?: boolean }[],
  paymentMethod: PaymentMethodId,
  buyer: Customer | null = null,
): string[] =>
  paperSaleProblems({
    lines: written.map((line) => ({ quantity: 1, isPicked: true, ...line })),
    paymentMethod,
    customer: buyer,
  });

describe("paperSaleProblems", () => {
  it.each([
    [
      "RF-VE-05: with the prices noted, nothing is missing",
      check([{ product: "Llave", price: 900 }], "cash"),
      [],
    ],
    [
      "RF-VE-05: each product without its price",
      check(
        [
          { product: "Llave", price: 0 },
          { product: "Disco", price: 0 },
        ],
        "cash",
      ),
      ["falta el precio", "falta el precio"],
    ],
    [
      "RF-VE-06: a product only typed, not picked from the list",
      check([{ product: "Llave", price: 900, isPicked: false }], "cash"),
      ["elegí el producto de la lista"],
    ],
    [
      "RF-VE-05: a product without its quantity",
      check([{ product: "Llave", price: 900, quantity: 0 }], "cash"),
      ["falta la cantidad"],
    ],
    ["RF-VE-05: an empty row is not a product", check([{ product: "  ", price: 0 }], "account"), []],
    [
      "RF-VE-04: on account, the customer is chosen",
      check([{ product: "Llave", price: 900 }], "account"),
      ["para cuenta corriente, elegí el cliente"],
    ],
    [
      "RF-VE-04: on account, a customer who cannot take it",
      check([{ product: "Llave", price: 900 }], "account", customer(false)),
      ["«Obras Sur» no puede llevar a cuenta"],
    ],
    [
      "RF-VE-04: on account, a customer who can take it",
      check([{ product: "Llave", price: 900 }], "account", customer(true)),
      [],
    ],
  ])("%s", (_, problems, expected) => {
    expect(problems).toEqual(expected);
  });
});
