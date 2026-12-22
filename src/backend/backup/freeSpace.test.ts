// ADR-0048 §8: the free space of the disk that holds the data, in percent.
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { freeSpacePercent } from "./freeSpace";

it("ADR-0048 §8: the free space of a real disk is a percent", async () => {
  const percent = await freeSpacePercent(tmpdir());
  expect(percent).toBeGreaterThan(0);
  expect(percent).toBeLessThanOrEqual(100);
});
