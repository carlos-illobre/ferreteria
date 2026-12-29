// RF-SC-06, RF-SC-10 (CU-25): what Vender opens with when the server does not answer.
import { afterEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { copyOf } from "@domain/Offline/offlineCopy";
import { accountOf, sellOf } from "@domain/Offline/offlineTestDevice";
import { serverContact } from "@domain/Offline/serverContact";
import * as api from "./api";
import { sellDataNow } from "./sellDataNow";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
  serverContact.onAnswer(null);
});

const copy = copyOf(accountOf("s1"), sellOf(500));

it("the server's, and the device keeps its settings", async () => {
  const keepSell = vi.spyOn(offlineDevice, "keepSell").mockResolvedValue();
  const data = await sellDataNow();
  expect(keepSell).toHaveBeenCalledWith(data);
});

it("RF-SC-10: in a cut, the device's, without customers and with an empty sale", async () => {
  vi.mocked(api.getSellData).mockRejectedValueOnce(new Error("offline"));
  vi.spyOn(offlineDevice, "read").mockResolvedValue(copy);
  serverContact.onSilence();
  expect(await sellDataNow()).toEqual({ ...copy.sell, sale: { lines: [], isCharged: false } });
});

it.each([
  ["without a copy", true, null],
  ["with the server answering", false, copy],
])("%s, the screen fails as always", async (_, isCut, kept) => {
  vi.mocked(api.getSellData).mockRejectedValueOnce(new Error("failed"));
  vi.spyOn(offlineDevice, "read").mockResolvedValue(kept);
  if (isCut) serverContact.onSilence();
  await expect(sellDataNow()).rejects.toThrow("failed");
});
