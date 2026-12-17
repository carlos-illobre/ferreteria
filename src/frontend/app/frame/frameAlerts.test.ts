// The frame's alerts set from the page and the network (ADR-0046): no connection (RF-GE-03), a new version
// (RF-GE-04, ADR-0041 §3), the screen that could not load (RF-GE-01) and what waits for its «Deshacer» when the
// page is hidden (RF-GE-05, ADR-0027 §3).
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { loadFailure } from "@lib/store/loadFailure";
import { waitingSends } from "@lib/ui/Toast/waitingSends";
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
  it("RF-GE-04: a screen the server refused for its version shows «Actualizar», not «Reintentar»", () => {
    watched();
    loadFailure.value = { error: failed("oldVersion"), retry };
    expect(frameAlerts.hasNewVersion.value).toBe(true);
    expect(frameAlerts.loadRetry.value).toBeNull();
  });

  it("RF-GE-04: any other failure is not a new version", () => {
    watched();
    loadFailure.value = { error: failed("loadFailed"), retry };
    expect(frameAlerts.hasNewVersion.value).toBe(false);
  });
});

describe("lo que espera su «Deshacer» (RF-GE-05, ADR-0027 §3)", () => {
  it("ADR-0027 §3: the page hidden (maybe closing) sends at once everything that waits", () => {
    const page = watched();
    const sends = [vi.fn(), vi.fn()];
    sends.forEach((send) => waitingSends.add(send));
    page.document.visibilityState = "hidden";
    page.document.dispatchEvent(new Event("visibilitychange"));
    sends.forEach((send) => expect(send).toHaveBeenCalledOnce());
  });

  it("ADR-0027 §3: the page shown again sends nothing: it still waits for its 5 s", () => {
    const page = watched();
    const send = vi.fn();
    waitingSends.add(send);
    page.document.dispatchEvent(new Event("visibilitychange"));
    expect(send).not.toHaveBeenCalled();
  });
});
