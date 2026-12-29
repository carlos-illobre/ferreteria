// RF-RS-25 RF-GE-05: what the deciding buttons wait for: one's own changes, until their new amounts show.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { reachOf } from "@lib/http/reachOf";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as api from "./api";
import { createReceipt, type OpenReceipt } from "./createReceipt";
import { receipts } from "./mocks/receipts";

vi.mock("./mocks/api", { spy: true });

const all = receipts.all;
beforeEach(() => (toastSettings.reachOf = reachOf));
afterEach(() => {
  receipts.all = all;
  toastSettings.reachOf = () => "refused";
  toastList.value = [];
  vi.clearAllMocks();
});
const opened = async (id = "carla-12"): Promise<OpenReceipt> => createReceipt(await api.getReceipt(id));
const words = { failed: "No se pudo", saved: "Listo" };

describe("while something of one's own is being saved", () => {
  it("RF-RS-25: it says so until the new amounts show, so nothing is decided over the old ones", async () => {
    const open = await opened("bruno-12");
    const before = open.receipt.value.net;
    expect(open.isSaving.value).toBe(false);
    const first = open.act(api.recalculate, words);
    const saving = open.act(
      (ref, key) => api.saveNews({ ...ref, news: { ...open.news.value, absences: 2 } }, key),
      words,
    );
    expect(open.isSaving.value).toBe(true);
    // The first is done and the second is not.
    await first;
    expect(open.isSaving.value).toBe(true);
    await saving;
    expect([open.isSaving.value, open.receipt.value.net === before]).toEqual([false, false]);
  });

  it("RF-GE-05: not saved, it does not wait for it; tried again, it does", async () => {
    const open = await opened();
    vi.mocked(api.saveNews).mockRejectedValueOnce(httpFailure("offline"));
    await open.addTo("holidays", 1);
    expect(open.isSaving.value).toBe(false);
    const retrying = lastToast()?.failure?.onRetry();
    expect(open.isSaving.value).toBe(true);
    await retrying;
    await vi.waitFor(() => expect(open.isSaving.value).toBe(false));
    expect(open.receipt.value.news.holidays).toBe(1);
  });
});
