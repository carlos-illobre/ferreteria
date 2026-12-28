// The store of Sugerencias (CU-17, RF-EM-01..03; ADR-0046 «Stores del frontend»): the list and its filters, the
// state changes saved with «Deshacer», what fails to save, and the reports sent while the screen is open.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sentReports } from "@domain/ReportShot/sentReports";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Report } from "@shared/feedback/types";
import * as api from "./api";
import { createFeedback } from "./createFeedback";
import { FeedbackContext, type FeedbackStore } from "./FeedbackContext";
import { feedbackActions } from "./feedbackActions";
import { followSent } from "./followSent";
import { reportLooks } from "./reportLooks";
import { useFeedback } from "./useFeedback";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<FeedbackStore> => {
  const feedback = createFeedback(await api.listReports());
  return { ...feedback, ...feedbackActions(feedback) };
};
const stateOf = (store: FeedbackStore, id: string): string | undefined =>
  store.items.value.find((report) => report.id === id)?.state;
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

afterEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.saveState).mockResolvedValue();
  toastList.value = [];
  sentReports.value = [];
});

describe("the list", () => {
  it("CU-17: pending first, by kind; the first one shown is open", async () => {
    const store = await loaded();
    expect(store.shown.value.map(({ id }) => id)).toEqual(["r1", "r2", "r3", "r4"]);
    expect(store.opened.value?.id).toBe("r1");
    store.pickKind("idea");
    expect(store.shown.value.map(({ id }) => id)).toEqual(["r2", "r4"]);
    store.pickState("done");
    expect(store.shown.value.map(({ id }) => id)).toEqual(["r5"]);
    store.pickKind("all");
    store.pickState("gone");
    expect(store.shown.value.map(({ id }) => id)).toEqual(["r6"]);
  });

  it("CU-17: with no reports, nothing is open", () => {
    expect(createFeedback([]).opened.value).toBeNull();
  });

  it("CU-17: every piece of Sugerencias reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useFeedback, (inner) => h(FeedbackContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("RF-EM-01: an error is red with its bug, an improvement yellow with its bulb", () => {
    expect([reportLooks.error.icon, reportLooks.idea.icon]).toEqual(["bug", "lightbulb"]);
  });
});

describe("changing a report's state (RF-EM-03)", () => {
  it("RF-EM-03: discarded at once and saved; «Deshacer» puts it back and saves that too", async () => {
    const store = await loaded();
    const [first] = store.items.value as [Report];
    store.setState(first, "gone");
    expect(stateOf(store, "r1")).toBe("gone");
    expect(lastToast()).toMatchObject({ text: "Descartado", isOk: false });
    lastToast()?.onUndo?.();
    expect(stateOf(store, "r1")).toBe("open");
    expect(vi.mocked(api.saveState).mock.calls).toEqual([
      ["r1", "gone"],
      ["r1", "open"],
    ]);
  });

  it("RF-EM-03: marked done once the backend has it, with «Deshacer»", async () => {
    const store = await loaded();
    const [first] = store.items.value as [Report];
    await store.markDone(first);
    expect(stateOf(store, "r1")).toBe("done");
    expect(lastToast()).toMatchObject({ text: "Marcado como hecho", isOk: true });
    lastToast()?.onUndo?.();
    expect(stateOf(store, "r1")).toBe("open");
    expect(vi.mocked(api.saveState).mock.calls).toEqual([
      ["r1", "done"],
      ["r1", "open"],
    ]);
  });

  it("RF-TE-23: asked again while it is being saved, it is marked once", async () => {
    const store = await loaded();
    const [first] = store.items.value as [Report];
    await Promise.all([store.markDone(first), store.markDone(first)]);
    expect(api.saveState).toHaveBeenCalledTimes(1);
  });

  it.each(failures)(
    "RF-GE-05: a change that is not saved (%s) stays on screen until «Reintentar»",
    async (kind) => {
      vi.mocked(api.saveState).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      const [first] = store.items.value as [Report];
      store.setState(first, "gone");
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar el estado del reporte"));
      expect(stateOf(store, "r1")).toBe("gone");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(api.saveState).toHaveBeenLastCalledWith("r1", "gone");
    },
  );

  it.each(failures)(
    "RF-GE-02: «Marcar hecho» that fails (%s) leaves it pending; «Reintentar» marks it",
    async (kind) => {
      vi.mocked(api.saveState)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      const [first] = store.items.value as [Report];
      await store.markDone(first);
      expect(stateOf(store, "r1")).toBe("open");
      expect(lastToast()).toMatchObject({ text: "No se pudo marcar el reporte como hecho" });
      expect(await lastToast()?.failure?.onRetry()).toBe(false);
      expect(stateOf(store, "r1")).toBe("open");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(stateOf(store, "r1")).toBe("done");
    },
  );
});

describe("reports sent in this visit (RF-EM-02)", () => {
  const sent = (id: string): Report => ({
    id,
    kind: "error",
    state: "open",
    message: "No cobra",
    from: "Vender",
    fromPath: "/sell",
    who: "usuario1@ejemplo.com",
    when: "Hoy, 12:00",
    shots: [{ name: "Vender", url: "/api/files/a.webp" }],
  });

  it("RF-EM-02: one sent before opening Sugerencias is on top, once", async () => {
    sentReports.value = [sent("s1"), sent("r2")];
    const store = await loaded();
    const stop = followSent(store);
    expect(store.items.value.map(({ id }) => id)).toEqual(["s1", "r1", "r2", "r3", "r4", "r5", "r6"]);
    expect(store.opened.value?.id).toBe("r1");
    stop();
  });

  it("RF-EM-02: one sent while it is open shows at once, opened, among the pending ones", async () => {
    const store = await loaded();
    const stop = followSent(store);
    store.pickState("done");
    sentReports.value = [sent("s2")];
    expect(store.state.value).toBe("open");
    expect(store.opened.value?.id).toBe("s2");
    stop();
  });
});
