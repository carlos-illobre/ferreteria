// S4 SRV-9 (ADR-0050 §6): the walks over the activity's chain run one after the other, also after one fails, and
// yield their turn.
import { describe, expect, it } from "vitest";
import { oneAtATime, yieldTurn } from "./auditChainTurn";

describe("one walk over the chain at a time", () => {
  it("S4 SRV-9: the second starts once the first ended, also when the first failed", async () => {
    const order: string[] = [];
    const first = oneAtATime(async () => {
      order.push("first starts");
      await yieldTurn();
      order.push("first ends");
      throw new Error("failed");
    });
    const second = oneAtATime(async () => {
      order.push("second");
      return 2;
    });
    await expect(first).rejects.toThrow("failed");
    expect(await second).toBe(2);
    expect(order).toEqual(["first starts", "first ends", "second"]);
  });

  it("S4 SRV-9: yielding lets what waits run first", async () => {
    let ran = false;
    setImmediate(() => (ran = true));
    await yieldTurn();
    expect(ran).toBe(true);
  });
});
