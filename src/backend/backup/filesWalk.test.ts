// RF-CF-32, ADR-0048 §17: whatever happens, and in any order, no file goes from a Google Drive while a copy kept there needs it.
import { afterEach, expect, it, vi } from "vitest";
import { refusedWalk, settleWalk, walkOn } from "./filesWalkFixtures";
import { startWalk } from "./filesWalkSteps";

afterEach(() => void vi.restoreAllMocks());

it.each(Array.from({ length: 9 }, (_, at) => at + 1))(
  "RF-CF-32: a random walk (%i) never loses a file a kept copy needs",
  async (seed) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const walk = await startWalk(seed);
    for (let step = 0; step < 60; step += 1)
      expect({ done: walk.done, lost: await walkOn(walk) }).toEqual({ done: walk.done, lost: [] });
    expect(await refusedWalk(walk)).toEqual([]);
    expect(await settleWalk(walk)).toEqual([0, 0, 0]);
  },
  60_000,
);
