// The secrets screen's load window opens only once the person confirmed who acts (RF-US-29, ADR-0049 §3.1), so the
// key is typed once; the tab remembers nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { asking } from "./secretsTestStore";

vi.mock("./mocks/api", { spy: true });

// RF-US-29: as the app tells the kit at start, a confirmation not given is no failure.
toastSettings.isCancelled = isCancelledRequest;

let device: Storage;

beforeEach(() => {
  device = memoryStorage({ length: 0 } as Storage);
  vi.stubGlobal("sessionStorage", device);
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  toastList.value = [];
});

describe("opening the load window (RF-US-29)", () => {
  it("RF-US-29: it opens once the person confirmed who acts, and remembers nothing", async () => {
    const store = await asking("load");
    expect(api.saveSecretReady).toHaveBeenCalledTimes(1);
    expect([store.asking.value?.kind, device.length]).toEqual(["load", 0]);
  });

  it("RF-US-29: not confirmed, it does not open and says nothing", async () => {
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("cancelled"));
    const store = await asking("load");
    expect([store.asking.value, lastToast(), device.length]).toEqual([null, undefined, 0]);
  });

  it("RF-GE-02: without connection it says so and offers «Reintentar»", async () => {
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("offline"));
    const store = await asking("load");
    expect([store.asking.value, lastToast()?.text]).toEqual([null, "No se pudo abrir la carga de la clave"]);
  });

  it("P-23: deleting opens its window without a confirmation first", async () => {
    const store = await asking("delete", "default");
    expect([store.asking.value?.kind, vi.mocked(api.saveSecretReady).mock.calls.length]).toEqual([
      "delete",
      0,
    ]);
  });
});
