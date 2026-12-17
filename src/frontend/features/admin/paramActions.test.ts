// The store of Administración, its parameters (CU-02, RF-CF-02; ADR-0046 «Stores del frontend»): typing, going
// back, discarding, saving for everyone with «Deshacer», and what fails to save.
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@lib/store/runHook";
import { toastList } from "@lib/ui/Toast/toastList";
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { ParamCell, ParamValues } from "@shared/admin/types";
import { accessActions } from "./accessActions";
import { AdminContext, type AdminStore } from "./AdminContext";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { paramActions } from "./paramActions";
import { useAdmin } from "./useAdmin";

vi.mock("./mocks/api", { spy: true });

const initials = Object.fromEntries(
  Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
) as ParamValues;
const loaded = async (): Promise<AdminStore> => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...paramActions(admin), ...accessActions(admin) };
};
const cellOf = (store: AdminStore, id: ParamCell["id"]): ParamCell =>
  store.cells.find((cell) => cell.id === id) as ParamCell;
const toast = (): (typeof toastList.value)[number] | undefined => toastList.value.at(-1);
const failure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "sessionExpired" ? 401 : 0, code: null, message: kind });
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => {
  vi.mocked(api.saveParams).mockImplementation(async (values) => ({ ...initials, ...values }) as ParamValues);
});

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("typing the parameters", () => {
  it("CU-02: every parameter shows its value in use; a valid change waits for «Guardar cambios»", async () => {
    const store = await loaded();
    expect(store.typed.value).toMatchObject({ pcts0: "300", round: "1.000", step0: "0,5" });
    store.type("pcts0", "350");
    store.type("round", "abc");
    expect(store.changed.value.map(({ id }) => id)).toEqual(["pcts0"]);
    expect(store.invalid.value.map(({ id }) => id)).toEqual(["round"]);
  });

  it("CU-02: «Volver a …» puts the initial value in the field", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    store.backToInitial(cellOf(store, "pcts0"));
    expect(store.typed.value.pcts0).toBe("300");
    expect(toast()).toMatchObject({ text: "Volvió a su valor inicial", isOk: true });
  });

  it("CU-02: «Descartar» brings back the values in use", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    store.discard();
    expect(store.changed.value).toEqual([]);
  });

  it("CU-02: every piece of Administración reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useAdmin, (inner) => h(AdminContext.Provider, { value: store }, inner))).toBe(store);
  });
});

describe("saving (RF-CF-02)", () => {
  it("RF-CF-02: only the changed values go; the fields show what the server answers", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    store.type("round", "500");
    await store.save();
    expect(api.saveParams).toHaveBeenCalledWith({ pcts0: 350, round: 500 });
    expect(store.saved.value).toMatchObject({ pcts0: 350, round: 500 });
    expect(store.changed.value).toEqual([]);
    expect(store.isSaving.value).toBe(false);
    expect(store.idleNote.value).toBe("Guardado recién");
    expect(toast()).toMatchObject({
      text: "Se guardaron los cambios",
      undoneText: "Volvieron los valores de antes",
    });
  });

  it("RF-CF-02: «Deshacer» shows the values of before at once and saves them for everyone", async () => {
    const store = await loaded();
    store.type("pcts0", "350");
    await store.save();
    expect(toast()?.undoneText).toBe("Volvió el valor de antes");
    toast()?.onUndo?.();
    expect(store.typed.value.pcts0).toBe("300");
    expect(store.idleNote.value).toBe("Sin cambios");
    expect(api.saveParams).toHaveBeenLastCalledWith({ pcts0: 300 });
  });

  it.each(failures)(
    "RF-GE-02: «Deshacer» that is not saved (%s) is said, with «Reintentar»",
    async (kind) => {
      const store = await loaded();
      store.type("pcts0", "350");
      await store.save();
      vi.mocked(api.saveParams).mockRejectedValueOnce(failure(kind));
      toast()?.onUndo?.();
      await vi.waitFor(() => expect(toast()?.text).toBe("No se pudieron volver los valores de antes"));
      expect(store.typed.value.pcts0).toBe("300");
      expect(await toast()?.failure?.onRetry()).toBe(true);
    },
  );

  it.each(failures)(
    "RF-GE-02: a save that fails (%s) keeps what was typed; «Reintentar» saves it",
    async (kind) => {
      vi.mocked(api.saveParams).mockRejectedValueOnce(failure(kind)).mockRejectedValueOnce(failure(kind));
      const store = await loaded();
      store.type("pcts0", "350");
      await store.save();
      expect(store.isSaving.value).toBe(false);
      expect(store.typed.value.pcts0).toBe("350");
      expect(toast()).toMatchObject({ text: "No se pudieron guardar los cambios" });
      expect(await toast()?.failure?.onRetry()).toBe(false);
      expect(await toast()?.failure?.onRetry()).toBe(true);
      expect(store.saved.value.pcts0).toBe(350);
    },
  );
});
