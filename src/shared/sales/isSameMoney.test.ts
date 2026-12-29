// RF-VE-08: whether what is given back is what the window said.
import { expect, it } from "vitest";
import { isSameMoney } from "./isSameMoney";

const cash = (amount: number) => ({ method: "cash" as const, amount });

it.each([
  ["the same in two payments", [cash(500), cash(700)], [cash(1200)], true],
  ["a cent of rounding", [cash(1200.01)], [cash(1200)], true],
  ["another amount", [cash(1201)], [cash(1200)], false],
  ["by another means", [{ method: "mp" as const, amount: 1200 }], [cash(1200)], false],
  ["nothing and nothing", [], [], true],
])("RF-VE-08: %s", (...[, one, other, isSame]) => {
  expect(isSameMoney(one, other)).toBe(isSame);
});
