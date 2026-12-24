// The secrets screen's store when a key cannot be sent (RF-CF-16, ADR-0049 §3.1; S3 PAN-1 PAN-2): the load window
// says so and keeps the key, «Probar y guardar» sends it again, and no notice is ever left that could send it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as api from "./api";
import { asking } from "./secretsTestStore";

vi.mock("./mocks/api", { spy: true });

// RF-US-29: as the app tells the kit at start, a confirmation not given is no failure.
toastSettings.isCancelled = isCancelledRequest;

const KEY = "github_pat_inventado1234";
const confirmNeeded = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 403, code: "confirm_needed", message: "Confirm." });
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => {
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  toastList.value = [];
});

describe("a key that cannot be sent", () => {
  it.each(failures)(
    "ADR-0049 §3.1 RF-CF-16 S3 PAN-1: a save that fails (%s) says so inside the window, which keeps the key; no notice can send it again",
    async (kind) => {
      vi.mocked(api.saveSecret).mockRejectedValueOnce(httpFailure(kind));
      const store = await asking("load");
      await store.save(KEY);
      expect([store.asking.value?.kind, store.isBusy.value, store.hasFailed.value]).toEqual([
        "load",
        false,
        true,
      ]);
      expect(lastToast()).toBeUndefined();
      await store.save(KEY);
      expect([store.data.value.secrets[0]?.state, store.hasFailed.value]).toEqual(["loaded", false]);
    },
  );

  it("ADR-0049 §3.1 S3 PAN-1: failed and cancelled, nothing is left that sends the key", async () => {
    vi.mocked(api.saveSecret).mockRejectedValueOnce(httpFailure("offline"));
    const store = await asking("load");
    await store.save(KEY);
    store.close();
    expect([store.hasFailed.value, toastList.value]).toEqual([false, []]);
    expect(api.saveSecret).toHaveBeenCalledTimes(1);
  });

  it("S3 PAN-1: a refusal after a failure shows only the refusal", async () => {
    vi.mocked(api.saveSecret).mockRejectedValueOnce(httpFailure("offline"));
    const store = await asking("load");
    await store.save(KEY);
    await store.save("clave-vencida");
    expect([store.refusal.value, store.hasFailed.value]).toEqual(["rejected", false]);
    vi.mocked(api.saveSecret).mockRejectedValueOnce(httpFailure("offline"));
    await store.save(KEY);
    expect([store.refusal.value, store.hasFailed.value]).toEqual([null, true]);
  });

  it("RF-US-29 S3 PAN-2: trying again after a failure, a confirmation that ran out is never told as saved", async () => {
    vi.mocked(api.saveSecret).mockRejectedValueOnce(httpFailure("offline"));
    const store = await asking("load");
    await store.save(KEY);
    vi.mocked(api.saveSecret).mockRejectedValueOnce(confirmNeeded());
    await store.save(KEY);
    expect([store.data.value.secrets[0]?.state, store.isConfirmedAgain.value, store.hasFailed.value]).toEqual(
      ["missing", true, false],
    );
    expect(lastToast()).toBeUndefined();
  });

  it("RF-US-29 S3 PAN-1: confirming again that fails says so inside the window", async () => {
    const store = await asking("load");
    vi.mocked(api.saveSecret).mockRejectedValueOnce(confirmNeeded());
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("offline"));
    await store.save(KEY);
    expect([store.isConfirmedAgain.value, store.hasFailed.value, lastToast()]).toEqual([
      false,
      true,
      undefined,
    ]);
  });
});
