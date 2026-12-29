// ADR-0060 §3: which earlier sign-ins this device has nothing left of.
import { expect, it } from "vitest";
import { createFinishedKeys } from "./finishedKeys";
import type { KeptEntry } from "./queueDb";
import { deviceKey, operation, rowsOf, testDevice } from "./queueFixtures";

it("an earlier one with everything sent; never the one in use, nor one that still has something", async () => {
  const device = await testDevice();
  const keys = createFinishedKeys(device.db, device.keeper.read);
  for (const id of ["k1", "k2", "k3"]) {
    await device.keeper.keep(deviceKey(id));
    await device.queue.add(operation(), 0);
  }
  expect(await keys.list()).toEqual([]);
  const [first, , third] = await rowsOf(device);
  await device.queue.drop(first as KeptEntry);
  await device.queue.drop(third as KeptEntry);
  expect(await keys.list()).toEqual(["k1"]);
  await keys.forget(["k1"]);
  expect(await keys.list()).toEqual([]);
});
