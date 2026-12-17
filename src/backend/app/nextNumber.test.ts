// ADR-0022 §5: correlative numbers (order P-0045) never repeat.
import { describe, expect, it } from "vitest";
import { nextNumber } from "./nextNumber";
import { testApp } from "./testApp";

describe("nextNumber", () => {
  it("ADR-0022 §5: each call gets the next number, from 1", async () => {
    const { db } = await testApp();
    const numbers = await Promise.all(
      [1, 2, 3].map(() => db.transaction().execute((trx) => nextNumber(trx, "order"))),
    );
    expect(numbers.sort()).toEqual([1, 2, 3]);
  });
});
