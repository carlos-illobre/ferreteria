// Cases of what a receiving adds to the stock and the state it leaves the order in (CU-13, RF-CO-06,
// RF-IN-09).
import { describe, expect, it } from "vitest";
import { orderAfterReceiving } from "./orderAfterReceiving";
import type { ReceivedLine } from "./types";
import { unitsToStock } from "./unitsToStock";

const line = (quantity: number, orderedQuantity: number | null, unitsPerPack = 1): ReceivedLine =>
  ({ quantity, orderedQuantity, unitsPerPack }) as ReceivedLine;

describe("orderAfterReceiving", () => {
  it.each([
    ["RF-CO-06: everything ordered came: received", [line(6, 6), line(2, 0)], "received"],
    ["RF-CO-06: more than ordered: received", [line(8, 6)], "received"],
    ["RF-CO-06: an ordered line came short: partly received", [line(6, 6), line(5, 6)], "partial"],
    ["RF-CO-07: without an order: received", [line(3, null)], "received"],
  ])("%s", (_, lines, expected) => {
    expect(orderAfterReceiving(lines)).toBe(expected);
  });
});

describe("unitsToStock", () => {
  it("RF-IN-09: a box of 10 adds 10 units", () => {
    expect(unitsToStock([line(2, null, 10), line(3, null)])).toEqual([{ unit: null, quantity: 23 }]);
  });

  it("RF-VE-18: 2 bags of 25 kg add 50 kg, apart from the units", () => {
    const bags = { ...line(2, null), unit: "kg" as const, content: 25 };
    expect(unitsToStock([bags])).toEqual([
      { unit: null, quantity: 0 },
      { unit: "kg", quantity: 50 },
    ]);
  });
});
