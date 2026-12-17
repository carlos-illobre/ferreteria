// Asking for a new parser from Anomalías (CU-03, RF-AN-02, RF-LP-02, RF-GE-02; ADR-0046 «Stores del frontend»): it
// waits for the server; failing (no connection, no token on the server) it says so and the anomaly stays as it was.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@lib/ui/Toast/lastToast";
import { toastList } from "@lib/ui/Toast/toastList";
import { waitingSends } from "@lib/ui/Toast/waitingSends";
import type { Anomaly } from "@shared/anomalies/types";
import { byId, loaded } from "./anomaliesTestStore";
import * as api from "./api";

vi.mock("./mocks/api", { spy: true });

const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("asking for a new parser (RF-LP-02)", () => {
  it("RF-LP-02: it waits for the server; the anomaly stays open with «Lector pedido» and the day", async () => {
    vi.mocked(api.askParser).mockResolvedValueOnce({ on: "16/12", state: "waiting" });
    const store = await loaded();
    await store.fix(byId(store, "a2"), "");
    expect(api.askParser).toHaveBeenCalledExactlyOnceWith("a2");
    expect(byId(store, "a2")).toMatchObject({
      review: null,
      detail: { request: { on: "16/12", state: "waiting" } },
    });
    expect(lastToast()?.text).toBe("Se pidió el lector nuevo: la planilla se importa sola cuando esté");
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.resolveAnomaly).not.toHaveBeenCalled();
  });

  it.each(failures)(
    "RF-GE-02: «%s» (or no token on the server) says so, closable, with «Reintentar»",
    async (kind) => {
      vi.mocked(api.askParser)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockResolvedValueOnce({ on: "16/12", state: "waiting" });
      const store = await loaded();
      await store.fix(byId(store, "a2"), "");
      expect(lastToast()).toMatchObject({
        text: "No se pudo pedir el lector nuevo",
        failure: { isClosable: true },
      });
      expect(byId(store, "a2").detail).not.toHaveProperty("request");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(byId(store, "a2").detail).toHaveProperty("request", { on: "16/12", state: "waiting" });
    },
  );

  it("RF-LP-02: one two parsers read is only marked reviewed, with its comment", async () => {
    const store = await loaded();
    const twoParsers: Anomaly = { ...byId(store, "a2"), id: "two", fix: "Marcar revisada" };
    store.items.value = [...store.items.value, twoParsers];
    await store.fix(twoParsers, "Se corrigió un lector");
    expect(api.askParser).not.toHaveBeenCalled();
    expect(byId(store, "two").review?.comment).toBe("Se corrigió un lector");
  });
});
