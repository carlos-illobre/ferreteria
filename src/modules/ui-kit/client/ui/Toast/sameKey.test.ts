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
