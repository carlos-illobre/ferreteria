// ADR-0060 §1: nothing says «done» before the disk has it, and what fails is told.
import { expect, it } from "vitest";
import { settled, written } from "./queueDb";
import { testDevice } from "./queueFixtures";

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
