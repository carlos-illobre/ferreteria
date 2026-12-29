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
import { createReceipt, type OpenReceipt, type ReceiptAction } from "./createReceipt";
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
    await open.decide(api.sendToReview, words);
    expect(api.sendToReview).not.toHaveBeenCalled();
    expect([open.news.value.holidays, open.receipt.value.status]).toEqual([0, "draft"]);
    await lastToast()?.failure?.onRetry();
    await vi.waitFor(() => expect(open.news.value.holidays).toBe(1));
    const [first, second] = vi.mocked(api.saveNews).mock.calls;
    expect(second).toEqual(first);
    // What is asked from there on is done.
    await open.decide(api.sendToReview, words);
    expect(open.receipt.value.status).toBe("review");
  });
});

describe("the steps", () => {
  it("RF-RS-25: each says it was done and leaves the receipt as it is now", async () => {
    const open = await opened();
    await open.decide(api.sendToReview, words);
    await open.decide(api.approveReceipt, words);
    expect(vi.mocked(api.approveReceipt).mock.calls[0]?.[0]).toEqual({ id: "carla-12", seen: 2 });
    expect(open.receipt.value.status).toBe("approved");
    expect(lastToast()?.text).toBe("Listo");
  });

  it("RF-RS-25: approved before the totals of a correction show, nothing is approved and the new amounts show", async () => {
    const open = await opened("bruno-12");
    const before = Number(open.receipt.value.net);
    const written = { cents: 100_000_000, reason: "La categoría es otra" };
    void open.act(
      (ref, key) => api.correctLine({ ...ref, correction: { line: "basic", written } }, key),
      words,
    );
    await open.decide(api.approveReceipt, words);
    expect(vi.mocked(api.approveReceipt).mock.calls.map(([ref]) => ref)).toEqual([
      { id: "bruno-12", seen: 1 },
    ]);
    expect(open.receipt.value).toMatchObject({ version: 2, status: "review" });
    expect(open.receipt.value.net).not.toBe(before);
    expect(lastToast()?.text).toBe("Otra persona lo cambió recién. Así quedó.");
  });

  it("RF-RS-25: changed by somebody else before «Aprobar», nothing is approved and the new amounts show", async () => {
    const open = await opened("bruno-12");
    const before = Number(open.receipt.value.net);
    // It comes in with what this person had just asked for.
    vi.mocked(api.recalculate).mockImplementationOnce(({ id, seen }) =>
      api.saveNews({ id, seen, news: { ...open.news.value, absences: 2 } }, "other"),
    );
    void open.act(api.recalculate, words);
    await open.decide(api.approveReceipt, words);
    expect(open.receipt.value).toMatchObject({ version: 2, status: "review", news: { absences: 2 } });
    expect(open.receipt.value.net).toBeLessThan(before);
    expect(lastToast()?.text).toBe("Otra persona lo cambió recién. Así quedó.");
    // Seen as it is now, it is approved.
    await open.decide(api.approveReceipt, words);
    expect(open.receipt.value.status).toBe("approved");
  });

  it("CU-26: refused, it says why and shows how it is now; if it cannot be read again, it stays as it was", async () => {
    const open = await opened();
    const code = "payslip_changed";
    const refused = new HttpError({ kind: "saveFailed", status: 409, code, message: code });
    vi.mocked(api.sendToReview).mockRejectedValueOnce(refused);
    vi.mocked(api.getReceipt).mockRejectedValueOnce(httpFailure("offline"));
    await open.decide(api.sendToReview, words);
    expect(lastToast()?.text).toBe("Otra persona lo cambió recién. Así quedó.");
    expect(open.receipt.value).toMatchObject({ version: 1, status: "draft" });
  });

  it("RF-RS-28 RF-RS-29 RF-RS-44: issued and signed over another version, nothing is done", async () => {
    const open = await opened("bruno-12");
    await open.decide(api.approveReceipt, words);
    const payment = { paidOn: "2027-01-04", lastDeposit: { on: "2026-12-10", month: "2026-11" } };
    const issue: ReceiptAction = (ref, key) => api.issueReceipt({ ...ref, payment }, key);
    await api.recalculate({ id: "bruno-12", seen: 2 }, "other");
    await open.decide(issue, words);
    expect(open.receipt.value).toMatchObject({ status: "review", number: null });
    await open.decide(api.approveReceipt, words);
    await open.decide(issue, words);
    expect(open.receipt.value).toMatchObject({ status: "issued", number: "00000013" });
    await api.markSigned({ id: "bruno-12", seen: 5, signedOn: "2027-01-04" }, "other");
    await open.decide((ref, key) => api.voidReceipt({ ...ref, reason: "Prueba" }, key), words);
    expect(open.receipt.value).toMatchObject({ status: "issued", signedOn: "2027-01-04" });
  });
});
