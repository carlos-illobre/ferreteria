// A column's count that changed jumps, not on the first paint (CU-03, CU-17: a card moved into a column).
// Vitest runs in Node: the hook is mounted as a screen would, on a made-up page (boardPageFixtures).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { el, fakePage, mountHook } from "./boardPageFixtures";
import { useBump } from "./useBump";

beforeEach(() => fakePage());
afterEach(() => vi.unstubAllGlobals());

describe("useBump", () => {
  it("CU-03: the count jumps when it changes, not when it is first drawn or drawn again the same", () => {
    const count = el("b");
    const hook = mountHook(({ n }: { n: number }) => useBump<Element>(n), { n: 2 });
    hook.value().current = count;
    hook.update({ n: 2 });
    expect(count.animations).toEqual([]);
    hook.update({ n: 3 });
    expect(count.animations).toHaveLength(1);
  });
});
