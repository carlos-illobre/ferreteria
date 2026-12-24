// ADR-0048 §8, ADR-0057 §3: the free space of the disk that holds the data, in percent and in bytes.
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { diskBytes, freeSpacePercent } from "./freeSpace";

it("ADR-0048 §8: the free space of a real disk is a percent", async () => {
  const percent = await freeSpacePercent(tmpdir());
  expect(percent).toBeGreaterThan(0);
  expect(percent).toBeLessThanOrEqual(100);
});

it("ADR-0057 §3: the free bytes of a real disk are within its total, as its percent says", async () => {
  const { freeBytes, totalBytes } = await diskBytes(tmpdir());
  expect(freeBytes).toBeGreaterThan(0);
  expect(freeBytes).toBeLessThanOrEqual(totalBytes);
  expect((freeBytes / totalBytes) * 100).toBeCloseTo(await freeSpacePercent(tmpdir()), 0);
});
