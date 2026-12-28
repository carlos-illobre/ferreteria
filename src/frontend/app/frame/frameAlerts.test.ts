// The frame's alerts set from the page and the network (ADR-0046): no connection (RF-GE-03), a new version
// (RF-GE-04, ADR-0041 §3), the screen that could not load (RF-GE-01) and what waits for its «Deshacer» when the
// page is hidden (RF-GE-05, ADR-0027 §3).
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { frameAlerts, watchFrameAlerts } from "./frameAlerts";

interface FakePage extends EventTarget {
  navigator: { onLine: boolean };
  document: EventTarget & { visibilityState: DocumentVisibilityState };
}

const watched = (isOnline = true): FakePage => {
  const page = Object.assign(new EventTarget(), {
    navigator: { onLine: isOnline },
    document: Object.assign(new EventTarget(), { visibilityState: "visible" as DocumentVisibilityState }),
  });
  watchFrameAlerts(page as unknown as Window);
  return page;
};
const failed = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "oldVersion" ? 426 : 0, code: null, message: kind });
const retry = (): Promise<boolean> => Promise.resolve(true);

afterEach(() => {
  frameAlerts.isOffline.value = false;
  frameAlerts.hasNewVersion.value = false;
  loadFailure.value = null;
  waitingSends.clear();
  toastList.value = [];
});

describe("sin conexión (RF-GE-03)", () => {
  it("RF-GE-03: a page that opens without a connection shows the notice at once", () => {
    watched(false);
    expect(frameAlerts.isOffline.value).toBe(true);
  });

  it("RF-GE-03: the notice follows the connection as it goes and comes back", () => {
    const page = watched();
    expect(frameAlerts.isOffline.value).toBe(false);
    page.navigator.onLine = false;
    page.dispatchEvent(new Event("offline"));
    expect(frameAlerts.isOffline.value).toBe(true);
    page.navigator.onLine = true;
    page.dispatchEvent(new Event("online"));
    expect(frameAlerts.isOffline.value).toBe(false);
  });
});

describe("no se pudo cargar (RF-GE-01)", () => {
  it("RF-GE-01: nothing failed, nothing to retry", () => {
    expect(frameAlerts.loadRetry.value).toBeNull();
  });

  it.each(["loadFailed", "offline", "sessionExpired"] as const)(
    "RF-GE-01: a screen that could not load (%s) offers its own retry",
    (kind) => {
      loadFailure.value = { error: failed(kind), retry };
      expect(frameAlerts.loadRetry.value).toBe(retry);
    },
  );

  it("RF-GE-01: a failure that is not the server's (a mock in development) offers its retry too", () => {
    loadFailure.value = { error: null, retry };
    expect(frameAlerts.loadRetry.value).toBe(retry);
  });
});

describe("hay una versión nueva (RF-GE-04)", () => {
  it("RF-GE-04: any request the server refused for its version, a load or a save, shows «Actualizar»", () => {
    watched();
    httpSettings.onOldVersion();
    expect(frameAlerts.hasNewVersion.value).toBe(true);
  });

  it("RF-GE-04: a screen refused for its version offers no «Reintentar»: only «Actualizar» helps", () => {
    loadFailure.value = { error: failed("oldVersion"), retry };
    expect(frameAlerts.loadRetry.value).toBeNull();
  });

  it("RF-GE-04: with a new version, no «No se pudo guardar» shows: its «Reintentar» would fail again", () => {
    watched();
    const failure = { retriedText: "Se guardó", onRetry: retry };
    showFailure({ text: "No se pudo guardar el cliente", ...failure });
    showToast({ text: "Venta cobrada" });
    httpSettings.onOldVersion();
    showFailure({ text: "No se pudo guardar el estado del reporte", ...failure });
    expect(toastList.value.map(({ text }) => text)).toEqual(["Venta cobrada"]);
  });

  it("RF-GE-04: without one, the notices stay", () => {
    watched();
    showFailure({ text: "No se pudo guardar el cliente", retriedText: "Se guardó", onRetry: retry });
    expect(toastList.value).toHaveLength(1);
  });
});

const unsaved = { key: "key", failedText: "", savedText: "" };

describe("lo que espera su «Deshacer» (RF-GE-05, ADR-0027 §3)", () => {
  it("ADR-0027 §3: the page hidden (maybe closing) sends at once everything that waits", () => {
    const page = watched();
    const sends = [vi.fn(async () => undefined), vi.fn(async () => undefined)];
    sends.forEach((send) => waitingSends.add({ ...unsaved, send, drop: vi.fn(), place: "" }));
    page.document.visibilityState = "hidden";
    page.document.dispatchEvent(new Event("visibilitychange"));
    sends.forEach((send) => expect(send).toHaveBeenCalledOnce());
  });

  it("ADR-0027 §3: the page shown again sends nothing: it still waits for its 5 s", () => {
    const page = watched();
    const send = vi.fn(async () => undefined);
    waitingSends.add({ ...unsaved, send, drop: vi.fn(), place: "" });
    page.document.dispatchEvent(new Event("visibilitychange"));
    expect(send).not.toHaveBeenCalled();
  });
});
