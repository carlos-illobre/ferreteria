// ADR-0028 §6: the same key while nobody knows whether a try arrived; a new one once the server said it was not done.
import { afterEach, expect, it, vi } from "vitest";
import { sameKey } from "./sameKey";
import { toastSettings } from "./toastSettings";

afterEach(() => (toastSettings.reachOf = () => "refused"));

it("ADR-0028 §6: lost or never sent, the next try is the same; refused, it is another", async () => {
  toastSettings.reachOf = (error) => (error as Error).message as "refused";
  const send = vi.fn<(key: string) => Promise<string>>().mockResolvedValue("done");
  for (const reach of ["unknown", "unsent", "refused"]) send.mockRejectedValueOnce(new Error(reach));
  const once = sameKey(send);
  for (const reach of ["unknown", "unsent", "refused"]) await expect(once()).rejects.toThrow(reach);
  expect(await once()).toBe("done");
  const [one, two, three, four] = send.mock.calls.map(([key]) => key);
  expect([one === two, two === three, three === four]).toEqual([true, true, false]);
});

// K-2 (#477): the answer lost, then a server that broke: a third try with another key could charge, or block, a second time.
it.each([
  [["failed"], false],
  [["unknown", "failed"], true],
  [["unknown", "unsent", "failed"], true],
  [["unknown", "refused", "failed"], false],
])("K-2 ADR-0028 §6: after %j, the next try is the same: %s", async (reaches, isSame) => {
  toastSettings.reachOf = (error) => (error as Error).message as "refused";
  const send = vi.fn<(key: string) => Promise<string>>().mockResolvedValue("done");
  for (const reach of reaches) send.mockRejectedValueOnce(new Error(reach));
  const once = sameKey(send);
  for (const reach of reaches) await expect(once()).rejects.toThrow(reach);
  await once();
  const keys = send.mock.calls.map(([key]) => key);
  expect(keys.at(-1) === keys.at(-2)).toBe(isSame);
});
