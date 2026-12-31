// ADR-0063: what waits serves once, for a while, and never grows past its most.
import { expect, it } from "vitest";
import { createOnceMemory } from "./onceMemory";

const at = (second: number): Date => new Date(Date.UTC(2026, 11, 16, 15, 0, second));

it("RF-RS-67 RF-RS-70: each serves once, until its time ends", () => {
  const memory = createOnceMemory<number>({ lastsMs: 10_000, most: 5 });
  memory.put("a", 1, at(0));
  expect([memory.take("a", at(9)), memory.take("a", at(9))]).toEqual([1, undefined]);
  memory.put("b", 2, at(0));
  expect(memory.take("b", at(10))).toBeUndefined();
});

it("ADR-0063 §4: past its most the oldest goes, and the ones that ran out do not count", () => {
  const memory = createOnceMemory<number>({ lastsMs: 10_000, most: 2 });
  memory.put("a", 1, at(0));
  memory.put("b", 2, at(5));
  memory.put("c", 3, at(6));
  expect(memory.take("a", at(6))).toBeUndefined();
  memory.put("d", 4, at(15));
  expect([memory.take("c", at(15)), memory.take("d", at(15))]).toEqual([3, 4]);
});
