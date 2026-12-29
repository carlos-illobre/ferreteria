// RF-VE-08: what is given back of a purchase on account already paid, and how it is said.
import { describe, expect, it } from "vitest";
import { givenBack } from "./givenBack";
import { givenBackText } from "./givenBackText";
import type { AccountPaid } from "./types";

const paid: AccountPaid = {
  payments: [
    { paymentId: "p3", method: "mp", amount: 2000 },
    { paymentId: "p2", method: "transfer", amount: 3000 },
    { paymentId: "p1", method: "cash", amount: 5000 },
  ],
  worth: { one: 1500 },
};
const amounts = (quantity: number) =>
  givenBack(paid, [{ lineId: "one", quantity }]).map(({ paymentId, amount }) => [paymentId, amount]);

describe("givenBack", () => {
  it.each([
    [
      "RF-VE-08: nothing kept, all of it, each payment by its means",
      0,
      [
        ["p3", 2000],
        ["p2", 3000],
        ["p1", 5000],
      ],
    ],
    [
      "RF-VE-08: what is above what is kept, the newest payment first",
      5,
      [
        ["p3", 2000],
        ["p2", 500],
      ],
    ],
    ["RF-VE-08: what is kept is worth more than what was paid: nothing", 7, []],
    ["RF-CC-05: less than half a peso is nothing", 6.6665, []],
  ])("%s", (_, quantity, expected) => {
    expect(amounts(quantity)).toEqual(expected);
  });

  it("RF-VE-08: a line that already came back whole counts for nothing", () => {
    expect(givenBack(paid, [{ lineId: "gone", quantity: 0 }])).toHaveLength(3);
  });
});

describe("givenBackText", () => {
  it("RF-VE-08: each means once, with all its payments", () => {
    expect(
      givenBackText([
        { method: "cash", amount: 5000 },
        { method: "cash", amount: 7000 },
      ]),
    ).toBe("$ 12.000 en efectivo");
    expect(givenBackText(paid.payments)).toBe(
      "$ 5.000 en efectivo, $ 2.000 por Mercado Pago y $ 3.000 por transferencia",
    );
  });
});
