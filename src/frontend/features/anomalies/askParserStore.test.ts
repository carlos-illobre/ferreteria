// Asking for a new parser from Anomalías (CU-03, RF-AN-02, RF-LP-02, RF-GE-02, RNF-31; ADR-0046 «Stores del
// frontend»): it waits for the server; failing it says so and the anomaly stays as it was; without the automatic
// request (no token on the server, GitHub down) the anomaly offers its sample to download.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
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
    expect(api.askParser).toHaveBeenCalledExactlyOnceWith("a2", expect.any(String));
    expect(byId(store, "a2")).toMatchObject({
      review: null,
      detail: { request: { on: "16/12", state: "waiting" } },
    });
    expect(lastToast()?.text).toBe("Se pidió el lector nuevo: la planilla se importa sola cuando esté");
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.resolveAnomaly).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-02: «%s» says so, closable, with «Reintentar»", async (kind) => {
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
  });

  it("RF-LP-02: one two parsers read is only marked reviewed, with its comment", async () => {
    const store = await loaded();
    const twoParsers: Anomaly = { ...byId(store, "a2"), id: "two", fix: "Marcar revisada" };
    store.items.value = [...store.items.value, twoParsers];
    await store.fix(twoParsers, "Se corrigió un lector");
    expect(api.askParser).not.toHaveBeenCalled();
    expect(byId(store, "two").review?.comment).toBe("Se corrigió un lector");
  });
});

const unopened = (code: string, status: number): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: "" });

describe("without the automatic request (RNF-31)", () => {
  it.each([
    ["parser_request_not_configured", 503, "notConfigured"],
    ["parser_request_failed", 502, "failed"],
  ] as const)("RF-LP-02: «%s» offers «Bajar la muestra»; nothing else changes", async (code, status, why) => {
    vi.mocked(api.askParser).mockRejectedValueOnce(unopened(code, status));
    const store = await loaded();
    await store.fix(byId(store, "a2"), "");
    expect(store.noAutoRequest.value).toEqual({ a2: why });
    expect(byId(store, "a2")).toMatchObject({ review: null });
    expect(byId(store, "a2").detail).not.toHaveProperty("request");
    const toast = lastToast();
    expect(toast).toMatchObject({
      text: "No se pudo pedir el lector nuevo",
      action: { label: "Bajar la muestra" },
    });
    expect(toast?.failure).toBeUndefined();
    toast?.action?.onClick();
    expect(api.getParserSample).toHaveBeenCalledExactlyOnceWith("a2");
  });

  it("RF-LP-02: once GitHub answers again, asking clears the sample's notice", async () => {
    vi.mocked(api.askParser)
      .mockRejectedValueOnce(unopened("parser_request_failed", 502))
      .mockResolvedValueOnce({ on: "16/12", state: "waiting" });
    const store = await loaded();
    await store.fix(byId(store, "a2"), "");
    await store.fix(byId(store, "a2"), "");
    expect(store.noAutoRequest.value).toEqual({});
    expect(byId(store, "a2").detail).toHaveProperty("request.state", "waiting");
  });

  it.each(failures)("RF-GE-02: the sample not downloaded («%s») says so, with «Reintentar»", async (kind) => {
    vi.mocked(api.getParserSample).mockRejectedValueOnce(httpFailure(kind));
    const store = await loaded();
    await store.downloadSample("a2");
    expect(lastToast()).toMatchObject({ text: "No se pudo bajar la muestra", failure: { isClosable: true } });
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(api.getParserSample).toHaveBeenCalledTimes(2);
  });
});
