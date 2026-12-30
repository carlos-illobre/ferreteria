// The store of the secrets screen (P-23, RF-CF-16, RF-US-29, ADR-0049 §3; ADR-0046 «Stores del frontend»): the load
// window opens once the person confirmed who acts (secretsOpening.test.ts); a key that cannot be sent
// (secretsFailures.test.ts); loading a key (kept or refused by its test), deleting one, and what
// fails or is not confirmed. ADR-0049 §3.1: the key is never written to the device's storage.
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { SecretsContext } from "./SecretsContext";
import { asking, loaded } from "./secretsTestStore";
import { useSecrets } from "./useSecrets";

vi.mock("./mocks/api", { spy: true });

// RF-US-29: as the app tells the kit at start, a confirmation not given is no failure.
toastSettings.isCancelled = isCancelledRequest;

const KEY = "github_pat_inventado1234";
const confirmNeeded = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 403, code: "confirm_needed", message: "Confirm." });
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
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

describe("how to renew a key (RF-CF-27)", () => {
  it("RF-CF-27: it opens without confirming who acts; from it, the window to replace the key", async () => {
    const store = await asking("renew", "expiring");
    expect(store.asking.value?.kind).toBe("renew");
    await store.ask({ kind: "load", id: "githubIssuesToken" });
    expect(store.asking.value?.kind).toBe("load");
  });
});

describe("loading a key", () => {
  it("ADR-0049 §3.1 §3.5: kept, the window closes, the row says it is loaded and it says «Clave de GitHub cargada.»", async () => {
    const store = await asking("load");
    await store.save(KEY);
    expect(api.saveSecret).toHaveBeenCalledWith({ secret: "githubIssuesToken", value: KEY });
    expect(store.data.value.secrets[0]?.state).toBe("loaded");
    expect([store.asking.value, store.isBusy.value]).toEqual([null, false]);
    expect(lastToast()).toMatchObject({ text: "Clave de GitHub cargada." });
  });

  it("ADR-0049 §3.5: refused by its test, nothing is kept, the window stays and says why", async () => {
    const store = await asking("load");
    await store.save("clave-vencida");
    expect([store.refusal.value, store.asking.value?.kind]).toEqual(["rejected", "load"]);
    expect(store.data.value.secrets[0]?.state).toBe("missing");
    expect(lastToast()).toBeUndefined();
    await store.ask({ kind: "load", id: "githubIssuesToken" });
    expect(store.refusal.value).toBeNull();
  });

  it("ADR-0049 §3.1 RF-US-29: the confirmation ran out while typing: confirmed again, the window stays with the key and nothing is kept on the device", async () => {
    const store = await asking("load");
    vi.mocked(api.saveSecret).mockRejectedValueOnce(confirmNeeded());
    await store.save(KEY);
    expect(api.saveSecretReady).toHaveBeenCalledTimes(2);
    expect([store.isConfirmedAgain.value, store.asking.value?.kind, store.isBusy.value]).toEqual([
      true,
      "load",
      false,
    ]);
    expect(device).toHaveLength(0);
    await store.save(KEY);
    expect([store.data.value.secrets[0]?.state, store.isConfirmedAgain.value]).toEqual(["loaded", false]);
  });

  it("RF-US-29: not confirming again changes nothing and says nothing", async () => {
    const store = await asking("load");
    vi.mocked(api.saveSecret).mockRejectedValueOnce(confirmNeeded());
    vi.mocked(api.saveSecretReady).mockRejectedValueOnce(httpFailure("cancelled"));
    await store.save(KEY);
    expect([
      store.asking.value?.kind,
      store.isConfirmedAgain.value,
      store.hasFailed.value,
      lastToast(),
    ]).toEqual(["load", false, false, undefined]);
  });
});

describe("deleting a key", () => {
  it("ADR-0049 §3.4: deleted, the window closes, the row says it is missing and it says «Clave de GitHub borrada.»", async () => {
    const store = await asking("delete", "default");
    await store.remove();
    expect(api.deleteSecret).toHaveBeenCalledWith({ secret: "githubIssuesToken" }, expect.any(String));
    expect([store.data.value.secrets[0]?.state, store.asking.value]).toEqual(["missing", null]);
    expect(lastToast()).toMatchObject({ text: "Clave de GitHub borrada." });
  });

  it.each(failures)(
    "RF-GE-02: a delete that fails (%s) keeps the key and offers «Reintentar»",
    async (kind) => {
      vi.mocked(api.deleteSecret).mockRejectedValueOnce(httpFailure(kind));
      const store = await asking("delete", "default");
      await store.remove();
      expect(store.data.value.secrets[0]?.state).toBe("loaded");
      expect(lastToast()).toMatchObject({ text: "No se pudo borrar la clave" });
    },
  );
});

describe("the windows", () => {
  it("P-23: closing forgets the window and the refusal; with no window open, nothing is sent", async () => {
    const store = await asking("load");
    store.refusal.value = "noAccess";
    store.close();
    expect([store.asking.value, store.refusal.value]).toEqual([null, null]);
    await store.save(KEY);
    await store.remove();
    expect([
      vi.mocked(api.saveSecret).mock.calls.length,
      vi.mocked(api.deleteSecret).mock.calls.length,
    ]).toEqual([0, 0]);
  });

  it("P-23: every piece reads the same store", () => {
    const value = loaded();
    expect(runHook(useSecrets, (inner) => h(SecretsContext.Provider, { value }, inner))).toBe(value);
  });
});

describe("the GitHub project of the requests (S3 SRV-2)", () => {
  it("S3 SRV-2: kept, the window closes, the row shows it and it says «Proyecto de GitHub guardado.»", async () => {
    const store = loaded("empty");
    await store.ask({ kind: "repo", id: "githubIssuesToken" });
    await store.saveRepo("ferreteria/pedidos");
    expect(api.saveIssuesRepo).toHaveBeenCalledWith({ repo: "ferreteria/pedidos" }, expect.any(String));
    expect([store.data.value.issuesRepo, store.asking.value]).toEqual(["ferreteria/pedidos", null]);
    expect(lastToast()).toMatchObject({ text: "Proyecto de GitHub guardado." });
  });

  it("S3 SRV-2: refused by the key's test, the one there was stays and the window says why", async () => {
    const store = loaded("default");
    await store.ask({ kind: "repo", id: "githubIssuesToken" });
    await store.saveRepo("dueno/sin-permiso");
    expect([store.refusal.value, store.asking.value?.kind]).toEqual(["noAccess", "repo"]);
    expect(store.data.value.issuesRepo).toBe("usuario-de-prueba/pedidos");
  });

  it.each(failures)("RF-GE-02: a save that fails (%s) says so with «Reintentar»", async (kind) => {
    vi.mocked(api.saveIssuesRepo).mockRejectedValueOnce(httpFailure(kind));
    const store = loaded("default");
    await store.ask({ kind: "repo", id: "githubIssuesToken" });
    await store.saveRepo("ferreteria/pedidos");
    expect(lastToast()).toMatchObject({ text: "No se pudo guardar el proyecto" });
    expect(store.isBusy.value).toBe(false);
  });
});
