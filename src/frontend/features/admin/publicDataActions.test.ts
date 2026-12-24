// The store of Administración with «Datos públicos» (RF-CF-16, ADR-0049 §4; ADR-0046 «Stores del frontend»): what
// the server sends, typing with the shared rules, «Descartar», saving with «Guardar cambios» and «Deshacer», and what
// fails to save.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { myPermissions } from "@domain/Access/myPermissions";
import type { PublicData } from "@shared/admin/types";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { paramActions } from "./paramActions";

vi.mock("./mocks/api", { spy: true });

const inUse: PublicData = { contactEmail: "usuario1@ejemplo.com" };
const loaded = async () => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...paramActions(admin) };
};
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => {
  vi.mocked(api.savePublicData).mockImplementation(async (changed) => ({ ...inUse, ...changed }));
});

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
  myPermissions.value = null;
});

describe("«Datos públicos» in the store", () => {
  it("RF-CF-16: they come with the parameters, as they are in use", async () => {
    const store = await loaded();
    expect(store.hasPublic).toBe(true);
    expect(store.typedPublic.value).toEqual(inUse);
  });

  it("ADR-0047 §3: without «Parámetros» the server sends none, and there is no such group", async () => {
    myPermissions.value = new Set(["users.manage"]);
    expect((await loaded()).hasPublic).toBe(false);
  });

  it("RF-CF-16: a valid change waits for «Guardar cambios»; one that breaks its rule cannot be saved", async () => {
    const store = await loaded();
    store.typePublic("contactEmail", "consultas@ejemplo.com");
    expect(store.changedPublic.value).toEqual(["contactEmail"]);
    expect(store.pendingCount.value).toBe(1);
    store.typePublic("contactEmail", "consultas@");
    expect(store.invalidPublic.value).toEqual(["contactEmail"]);
    expect(store.hasInvalid.value).toBe(true);
  });

  it("ADR-0049 §4: emptying one is a change («Sin cargar»)", async () => {
    const store = await loaded();
    store.typePublic("contactEmail", "");
    expect(store.changedPublic.value).toEqual(["contactEmail"]);
    expect(store.hasInvalid.value).toBe(false);
  });

  it("CU-02: «Descartar» brings back the values in use", async () => {
    const store = await loaded();
    store.typePublic("contactEmail", "consultas@ejemplo.com");
    store.discard();
    expect(store.typedPublic.value).toEqual(inUse);
    expect(store.pendingCount.value).toBe(0);
  });
});

describe("saving «Datos públicos» (RF-CF-16)", () => {
  it("RF-CF-16: only the changed one goes, with the parameters; the fields show what the server answers", async () => {
    const store = await loaded();
    store.typePublic("contactEmail", "consultas@ejemplo.com");
    store.type("pcts0", "350");
    await store.save();
    expect(api.savePublicData).toHaveBeenCalledWith({ contactEmail: "consultas@ejemplo.com" });
    expect(api.saveParams).toHaveBeenCalledWith({ pcts0: 350 });
    expect(store.savedPublic.value).toEqual({ contactEmail: "consultas@ejemplo.com" });
    expect(store.pendingCount.value).toBe(0);
    expect(lastToast()?.undoneText).toBe("Volvieron los valores de antes");
  });

  it("S3 SRV-2: the GitHub project of the requests is not one of them: Claves de servicios sets it", async () => {
    expect(Object.keys((await loaded()).typedPublic.value)).toEqual(["contactEmail"]);
  });

  it("RF-CF-16: without a change of its own, only the parameters go", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    await store.save();
    expect(api.savePublicData).not.toHaveBeenCalled();
    expect(store.savedPublic.value).toEqual(inUse);
  });

  it("RF-CF-16: «Deshacer» shows the one of before at once and saves it for everyone", async () => {
    const store = await loaded();
    store.typePublic("contactEmail", "consultas@ejemplo.com");
    await store.save();
    expect(lastToast()?.undoneText).toBe("Volvió el valor de antes");
    lastToast()?.onUndo?.();
    expect(store.typedPublic.value).toEqual(inUse);
    expect(api.savePublicData).toHaveBeenLastCalledWith({ contactEmail: inUse.contactEmail });
  });

  it.each(failures)(
    "RF-GE-02: a save that fails (%s) keeps what was typed; «Reintentar» saves it",
    async (kind) => {
      vi.mocked(api.savePublicData).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.typePublic("contactEmail", "consultas@ejemplo.com");
      await store.save();
      expect(store.typedPublic.value.contactEmail).toBe("consultas@ejemplo.com");
      expect(lastToast()).toMatchObject({ text: "No se pudieron guardar los cambios" });
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(store.savedPublic.value.contactEmail).toBe("consultas@ejemplo.com");
    },
  );
});
