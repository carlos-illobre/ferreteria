// ADR-0060 §3: the browser's data was deleted while the sign-in went on.
import { expect, it } from "vitest";
import { deviceKey, operation, plant, rowsOf, testDevice, type TestDevice } from "./queueFixtures";

const placesOf = async (device: TestDevice): Promise<number[]> =>
  (await rowsOf(device)).map(({ position }) => position);

it("RF-SC-13: it goes on after the places the server already has, never over them nor back", async () => {
  const device = await testDevice();
  const given = { ...deviceKey("k1"), last: 4 };
  await device.keeper.keep(given);
  await device.queue.add(operation(), 0);
  await device.keeper.keep(given);
  await device.queue.add(operation(), 0);
  expect(await placesOf(device)).toEqual([5, 6]);
});

it("ADR-0060 §2: a damaged count is not mended by the server's: nothing is written with it", async () => {
  const device = await testDevice();
  await plant(device, ["positions", "k1"], "many");
  await device.keeper.keep({ ...deviceKey("k1"), last: 4 });
  await expect(device.queue.add(operation(), 0)).rejects.toThrow("damaged");
  expect(await placesOf(device)).toEqual([]);
});
