// The store of Anomalías (CU-03, RF-AN-01, RF-AN-02, RF-LP-02; ADR-0046 «Stores del frontend»): a resolution shows at
// once and is sent once «Deshacer» is gone; asking for a parser waits for the server and, failing, says so.
import { h, type ComponentChildren } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { anomalyCountRound } from "@domain/Anomaly/anomalyCountRound";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { AnomaliesContext } from "./AnomaliesContext";
import { byId, loaded } from "./anomaliesTestStore";
import * as api from "./api";
import { createAnomalies } from "./createAnomalies";
import { useAnomalies } from "./useAnomalies";

vi.mock("./mocks/api", { spy: true });

const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("the list (CU-03)", () => {
  it("RF-AN-01: filtered by kind and by date; the reviewed ones are in sight on the computer, asked for on the phone", async () => {
    const store = await loaded();
    expect(store.shown.value).toHaveLength(21);
    await store.pickKind("parser");
    expect(store.shown.value.map(({ id }) => id)).toEqual(["a2", "a8", "a9"]);
    await store.pickSince("1");
    expect(store.shown.value.map(({ id }) => id)).toEqual(["a2"]);
    await store.toggleDone();
    await store.pickKind("all");
    await store.pickSince("all");
    expect(store.shown.value).toHaveLength(16);
    const phone = await loaded(true);
    expect([phone.shown.value.length, phone.opened.value?.id]).toEqual([16, "a1"]);
  });

  it("RF-AN-01: the menu's badge counts the open ones", async () => {
    await loaded();
    expect(openAnomalyCount.value).toBe(16);
  });

  it("CU-03: every piece reads the store with useAnomalies", async () => {
    const store = await loaded();
    const around = (inner: ComponentChildren) => h(AnomaliesContext.Provider, { value: store }, inner);
    expect(runHook(useAnomalies, around)).toBe(store);
  });

  it("CU-03: with no anomalies nothing is open", () => {
    expect(createAnomalies({ anomalies: [], open: {}, total: 0 }, false).opened.value).toBeNull();
  });
});

describe("resolving an anomaly (RF-AN-02)", () => {
  it("S5 UI-5: «Deshacer» once the menu's numbers started again (other permissions, another account) leaves them as they are", async () => {
    const store = await loaded();
    await store.fix(byId(store, "a3"), "");
    expect(openAnomalyCount.value).toBe(15);
    anomalyCountRound.value += 1;
    openAnomalyCount.value = 4;
    lastToast()?.onUndo?.();
    expect(openAnomalyCount.value).toBe(4);
  });

  it("RF-AN-02: the suggested way shows it reviewed at once and is sent 5 s later", async () => {
    const store = await loaded();
    await store.fix(byId(store, "a3"), "");
    expect(byId(store, "a3").review).toEqual({
      label: "Revisada recién",
      comment: "Quedarse con lo contado",
    });
    expect(openAnomalyCount.value).toBe(15);
    expect(lastToast()).toMatchObject({
      text: "«El conteo no coincide»: quedarse con lo contado",
      isOk: true,
    });
    expect(api.resolveAnomaly).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.resolveAnomaly).toHaveBeenCalledExactlyOnceWith(
      { id: "a3", way: "main", comment: "" },
      expect.stringMatching(/^[0-9a-f-]{36}$/),
    );
  });

  it("RF-AN-02, RF-CO-08: «Elegir otro» links it with the product picked; a comment written stays", async () => {
    const store = await loaded();
    const screw = { id: "p-108", name: "Tornillo" };
    store.link(byId(store, "a4"), screw, "");
    expect(byId(store, "a4").review?.comment).toBe("Vincular con Tornillo");
    expect(lastToast()?.text).toBe("«Producto provisorio para vincular»: vincular con Tornillo");
    store.link(byId(store, "a3"), screw, "Es otro tornillo");
    expect(byId(store, "a3").review?.comment).toBe("Es otro tornillo");
    store.resolve(byId(store, "a1"), "other", "");
    expect(byId(store, "a1").review?.comment).toBe(byId(store, "a1").alt);
    await vi.advanceTimersByTimeAsync(5000);
    expect(vi.mocked(api.resolveAnomaly).mock.calls.map(([body]) => body)).toEqual([
      { id: "a4", way: "other", comment: "Vincular con Tornillo", productId: "p-108" },
      { id: "a3", way: "other", comment: "Es otro tornillo", productId: "p-108" },
      { id: "a1", way: "other", comment: "" },
    ]);
  });

  it("RNF-08: «Deshacer» reopens it and sends nothing", async () => {
    const store = await loaded();
    store.resolve(byId(store, "a1"), "main", "");
    lastToast()?.onUndo?.();
    expect([byId(store, "a1").review, openAnomalyCount.value]).toEqual([null, 16]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.resolveAnomaly).not.toHaveBeenCalled();
  });

  it.each(failures)(
    "RF-GE-05: «%s» keeps it reviewed on screen, in a notice with «Reintentar»",
    async (kind) => {
      vi.mocked(api.resolveAnomaly).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.resolve(byId(store, "a1"), "main", "");
      await vi.advanceTimersByTimeAsync(5000);
      expect(lastToast()).toMatchObject({ text: "No se pudo guardar «La factura de ERPA trae otro precio»" });
      expect(byId(store, "a1").review).not.toBeNull();
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(api.resolveAnomaly).toHaveBeenCalledTimes(2);
    },
  );
});
