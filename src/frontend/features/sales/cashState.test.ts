// How a day's cash register is, in the order that counts (CU-10, RF-VE-09, RF-VE-13).
import { expect, it } from "vitest";
import { cashState } from "./cashState";

const opening = { time: "09:12", by: "Ana", change: 0 };
const uncounted = { time: "18:42", closedWith: "sale" as const, expected: 0, late: null };
const close = { time: "19:05", by: "Ana", differences: [], late: null };

it.each([
  ["unopened", { opening: null, close: null, uncounted: null }],
  ["open", { opening, close: null, uncounted: null }],
  ["uncounted", { opening, close: null, uncounted }],
  ["closed", { opening, close, uncounted: null }],
] as const)("RF-VE-09: %s", (state, day) => {
  expect(cashState(day)).toBe(state);
});
