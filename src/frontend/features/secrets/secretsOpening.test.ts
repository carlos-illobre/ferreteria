// The secrets screen's load window opens only once the person confirmed who acts (RF-US-29, ADR-0049 §3.1), so the
// key is typed once; on the computer that goes to Google and back, and the window that waited opens by itself. The
// tab remembers which key, never a value.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { asking, loaded, valuesOf } from "./secretsTestStore";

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

// S6 UI-2: what the tab keeps is for the account the server said is in (personValue).
beforeEach(() => {
  whoIsIn.value = accountMark("usuario1@ejemplo.com");
});
afterEach(() => {
  whoIsIn.value = null;
});

describe("opening the load window (RF-US-29)", () => {
  it("RF-US-29: it opens once the person confirmed who acts, and remembers nothing", async () => {
    const store = await asking("load");
    expect(api.saveSecretReady).toHaveBeenCalledTimes(1);
    expect([store.asking.value?.kind, valuesOf(device)]).toEqual(["load", []]);
  });

  it("RF-US-29: not confirmed, it does not open and says nothing", async () => {
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("cancelled"));
    const store = await asking("load");
    expect([store.asking.value, lastToast(), valuesOf(device)]).toEqual([null, undefined, []]);
  });

  it("RF-GE-02: without connection it says so and offers «Reintentar»", async () => {
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("offline"));
    const store = await asking("load");
    expect([store.asking.value, lastToast()?.text]).toEqual([null, "No se pudo abrir la carga de la clave"]);
  });

  it("RF-US-29: back from confirming with Google, the window that waited opens by itself, once", async () => {
    vi.mocked(api.saveSecretReady).mockReturnValueOnce(new Promise(() => undefined));
    void loaded().ask({ kind: "load", id: "githubIssuesToken" });
    // Only which key, and whose (S6 UI-2), never a value.
    expect(valuesOf(device).map((kept) => (JSON.parse(kept) as { value: string }).value)).toEqual([
      "githubIssuesToken",
    ]);
    const back = loaded();
    await back.resume();
    expect([back.asking.value?.kind, valuesOf(device)]).toEqual(["load", []]);
    const again = loaded();
    await again.resume();
    expect(again.asking.value).toBeNull();
  });

  it("P-23: deleting opens its window without a confirmation first", async () => {
    const store = await asking("delete", "default");
    expect([store.asking.value?.kind, vi.mocked(api.saveSecretReady).mock.calls.length]).toEqual([
      "delete",
      0,
    ]);
  });
});
