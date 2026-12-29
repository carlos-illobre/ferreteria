// RF-RS-34: amounts as the receipt writes them.
import { expect, it } from "vitest";
import { formatMoney } from "./formatMoney";

it.each([
  [0, "$ 0,00"],
  [5, "$ 0,05"],
  [99_999, "$ 999,99"],
  [100_000, "$ 1.000,00"],
  [161_876_601, "$ 1.618.766,01"],
  [-16_555_176, "− $ 165.551,76"],
])("RF-RS-34: %d cents are «%s»", (cents, text) => {
  expect(formatMoney(cents)).toBe(text);
});
