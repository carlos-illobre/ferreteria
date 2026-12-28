// ADR-0060 §1: nothing says «done» before the disk has it, and what fails is told.
import { expect, it } from "vitest";
import { settled, written } from "./queueDb";
import { deviceKey, operation, testDevice } from "./queueFixtures";

it("RF-SC-07: a write the database refuses is told, and undoes the ones with it", async () => {
  const { db } = await testDevice();
  const twice = written(db, ["halves"], async (transaction) => {
    const halves = transaction.objectStore("halves");
    halves.put("new", "other");
    await settled(halves.add("one", "same"));
    await settled(halves.add("two", "same"));
  });
  await expect(twice).rejects.toThrow();
  expect(await settled(db.transaction("halves").objectStore("halves").getAll())).toEqual([]);
});

it("D6: a newer version of the application opens its database; this tab lets go and says it cannot keep", async () => {
  const device = await testDevice();
  await device.keeper.keep(deviceKey("k1"));
  const newer = indexedDB.open(device.name, 2);
  (await settled(newer)).close();
  await expect(device.queue.add(operation(), 0)).rejects.toThrow();
});
