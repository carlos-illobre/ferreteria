// CU-26 RF-RS-13 RF-RS-25 RF-GE-05 ADR-0028 §6: what is done to an open receipt goes one after the other, and nothing goes on over what was
// not saved.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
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

describe("what happened in the month", () => {
  it("RF-RS-13: is seen at once, never under zero, and the receipt is worked out again without a notice", async () => {
    const open = await opened();
    const before = Number(open.receipt.value.net);
    const saving = open.addTo("absences", -1);
    expect(open.news.value.absences).toBe(0);
    await saving;
    expect(open.receipt.value).toMatchObject({ version: 2, news: { absences: 0 } });
    expect(open.receipt.value.net).toBeGreaterThan(before);
    await open.addTo("absences", -1);
    expect(open.news.value.absences).toBe(0);
    expect(lastToast()).toBeUndefined();
  });

  it("RF-RS-13: several taps go in one save, and one tapped meanwhile, in the next", async () => {
    const open = await opened();
    // One more while the first two are on their way.
    let more: Promise<void> | null = null;
    vi.mocked(api.saveNews).mockImplementationOnce(async ({ id, seen }) => {
      more = open.addTo("holidays", 1);
      return { id, version: seen };
    });
    void open.addTo("holidays", 1);
    await open.addTo("holidays", 1);
    expect(open.news.value.holidays).toBe(3);
    await more;
    expect(vi.mocked(api.saveNews).mock.calls.map(([asked]) => asked.news.holidays)).toEqual([2, 3]);
    expect(open.news.value.holidays).toBe(3);
  });

  it("RF-GE-05: not saved, it goes back to what is there, what was asked after it is not done, and «Reintentar» saves what was written", async () => {
    const open = await opened();
    vi.mocked(api.saveNews).mockRejectedValueOnce(httpFailure("offline"));
    void open.addTo("holidays", 1);
    await open.act(api.sendToReview, words);
    expect(api.sendToReview).not.toHaveBeenCalled();
    expect([open.news.value.holidays, open.receipt.value.status]).toEqual([0, "draft"]);
    await lastToast()?.failure?.onRetry();
    await vi.waitFor(() => expect(open.news.value.holidays).toBe(1));
    const [first, second] = vi.mocked(api.saveNews).mock.calls;
    expect(second).toEqual(first);
    // What is asked from there on is done.
    await open.act(api.sendToReview, words);
    expect(open.receipt.value.status).toBe("review");
  });
});

describe("the steps", () => {
  it("RF-RS-25: each from the version the one before left", async () => {
    const open = await opened();
    void open.act(api.sendToReview, words);
    await open.act(api.approveReceipt, words);
    expect(vi.mocked(api.approveReceipt).mock.calls[0]?.[0]).toEqual({ id: "carla-12", seen: 2 });
    expect(open.receipt.value.status).toBe("approved");
    expect(lastToast()?.text).toBe("Listo");
  });

  it("CU-26: refused, it says why and shows how it is now; if it cannot be read again, it stays as it was", async () => {
    const open = await opened();
    const code = "payslip_changed";
    const refused = new HttpError({ kind: "saveFailed", status: 409, code, message: code });
    vi.mocked(api.sendToReview).mockRejectedValueOnce(refused);
    vi.mocked(api.getReceipt).mockRejectedValueOnce(httpFailure("offline"));
    await open.act(api.sendToReview, words);
    expect(lastToast()?.text).toBe("Otra persona lo cambió recién. Así quedó.");
    expect(open.receipt.value).toMatchObject({ version: 1, status: "draft" });
  });
});
