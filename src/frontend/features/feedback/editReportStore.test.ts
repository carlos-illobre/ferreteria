// The store of Sugerencias (CU-17 RF-EM-06; ADR-0046 «Stores del frontend»): a report edited in its window, which closes once it is
// saved, and stays when somebody else got there first.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Report } from "@shared/feedback/types";
import * as api from "./api";
import { firstReport, loadedFeedback, notices, refusal } from "./feedbackStoreFixtures";
import type { ReportChange } from "./reportChange";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("editing a report (RF-EM-06)", () => {
  const changeOf = ({ id, version, shots }: Report, message: string): ReportChange => ({
    ...{ reportId: id, version, kind: "idea", message, kept: shots },
    added: [{ name: "Imagen 1", image: new Blob(["x"]) }],
  });

  it("RF-EM-06: it says who edited it, keeps the original, and the window closes", async () => {
    const store = await loadedFeedback();
    const { message } = firstReport(store);
    store.editing.value = "r1";
    expect(await store.edit(changeOf(firstReport(store), "Mejor así"))).toBe(true);
    expect(firstReport(store)).toMatchObject({
      ...{ kind: "idea", message: "Mejor así", version: 1 },
      edit: { original: { kind: "error", message } },
    });
    expect([firstReport(store).shots.length, store.editing.value]).toEqual([2, null]);
  });

  it("RF-EM-06: over somebody else's edit it is not saved: the window stays, with what the report says now", async () => {
    const store = await loadedFeedback();
    const theirs = { ...firstReport(store), message: "Lo de otro", version: 1 };
    store.editing.value = "r1";
    vi.mocked(api.editReport).mockRejectedValueOnce(refusal("report_changed"));
    vi.mocked(api.seeReport).mockResolvedValueOnce(theirs);
    expect(await store.edit(changeOf(firstReport(store), "Lo mío"))).toBe(false);
    expect([firstReport(store).message, store.editing.value, notices()]).toEqual(["Lo de otro", "r1", []]);
  });

  it("RF-EM-06, RF-GE-02: if what it says now does not come, or it fails, the notice offers to try again", async () => {
    const store = await loadedFeedback();
    store.editing.value = "r1";
    vi.mocked(api.editReport)
      .mockRejectedValueOnce(refusal("report_changed"))
      .mockRejectedValueOnce(new Error("broken"));
    vi.mocked(api.seeReport).mockRejectedValueOnce(httpFailure("offline"));
    expect(await store.edit(changeOf(firstReport(store), "Lo mío"))).toBe(false);
    expect(notices()).toEqual(["No se pudo guardar el reporte"]);
    expect(await lastToast()?.failure?.onRetry()).toBe(false);
    store.editing.value = "r2";
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(store.editing.value).toBe("r2");
  });
});
