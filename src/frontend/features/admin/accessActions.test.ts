// The store of Administración, who may sign in and the categories of fixed costs (CU-01 RF-US-01 RF-US-11, CU-02
// RF-RE-03): each change shows at once, is saved and can be undone; what fails to save is said.
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@lib/ui/Toast/toastList";
import { accessActions } from "./accessActions";
import type { AdminStore } from "./AdminContext";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { paramActions } from "./paramActions";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<AdminStore> => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...paramActions(admin), ...accessActions(admin) };
};
const emails = (store: AdminStore): string[] => store.users.value.map(({ email }) => email);
const toast = (): (typeof toastList.value)[number] | undefined => toastList.value.at(-1);
const failure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "sessionExpired" ? 401 : 0, code: null, message: kind });
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("who may sign in", () => {
  it("RF-US-01: an account is authorized at once and saved; «Deshacer» removes it", async () => {
    const store = await loaded();
    expect(store.addUser(" Nuevo@Example.com")).toBe(true);
    expect(emails(store).at(-1)).toBe("nuevo@example.com");
    expect(api.addUser).toHaveBeenCalledWith("nuevo@example.com");
    expect(toast()).toMatchObject({ text: "Se autorizó a nuevo@example.com", isOk: true });
    toast()?.onUndo?.();
    expect(emails(store)).not.toContain("nuevo@example.com");
    expect(api.removeUser).toHaveBeenCalledWith("nuevo@example.com");
  });

  it("RF-US-01: what is not an address is said and nothing is saved", async () => {
    const store = await loaded();
    expect(store.addUser("juan")).toBe(false);
    expect(toast()?.text).toBe("Escribí un correo completo");
    expect(api.addUser).not.toHaveBeenCalled();
  });

  it("RF-US-01: an account already listed is not added twice", async () => {
    const store = await loaded();
    expect(store.addUser("usuario2@ejemplo.com")).toBe(true);
    expect(emails(store)).toHaveLength(4);
    expect(api.addUser).not.toHaveBeenCalled();
  });

  it("CU-01: an account is removed at once and saved; «Deshacer» puts it back at its place", async () => {
    const store = await loaded();
    store.removeUser("usuario2@ejemplo.com");
    expect(emails(store)).not.toContain("usuario2@ejemplo.com");
    expect(api.removeUser).toHaveBeenCalledWith("usuario2@ejemplo.com");
    expect(toast()?.text).toBe("Se quitó a usuario2@ejemplo.com");
    toast()?.onUndo?.();
    expect(emails(store)[1]).toBe("usuario2@ejemplo.com");
    expect(api.addUser).toHaveBeenCalledWith("usuario2@ejemplo.com");
  });

  it.each(["usuario1@ejemplo.com", "nadie@ejemplo.com"])(
    "RF-US-11: one's own account, or one not listed (%s), is not removed",
    async (email) => {
      const store = await loaded();
      store.removeUser(email);
      expect(emails(store)).toHaveLength(4);
      expect(api.removeUser).not.toHaveBeenCalled();
    },
  );

  it.each(failures)(
    "RF-GE-02: a change that is not saved (%s) stays on screen until «Reintentar»",
    async (kind) => {
      vi.mocked(api.removeUser).mockRejectedValueOnce(failure(kind));
      const store = await loaded();
      store.removeUser("usuario2@ejemplo.com");
      await vi.waitFor(() => expect(toast()?.text).toBe("No se pudo guardar quién puede entrar"));
      expect(emails(store)).not.toContain("usuario2@ejemplo.com");
      expect(await toast()?.failure?.onRetry()).toBe(true);
      expect(api.removeUser).toHaveBeenCalledTimes(2);
    },
  );
});

describe("categories of fixed costs (RF-RE-03)", () => {
  it("RF-RE-03: one is added at the end and saved; a repeated one is not", async () => {
    const store = await loaded();
    store.addCategory("Seguros");
    store.addCategory("Alquiler");
    expect(store.categories.value).toEqual([
      "Alquiler",
      "Sueldos",
      "Servicios",
      "Impuestos",
      "Otros",
      "Seguros",
    ]);
    expect(vi.mocked(api.addCategory).mock.calls).toEqual([["Seguros", 5]]);
  });

  it("RF-RE-03: one taken out is saved; «Deshacer» puts it back at its place", async () => {
    const store = await loaded();
    store.removeCategory("Sueldos");
    expect(store.categories.value).not.toContain("Sueldos");
    expect(api.removeCategory).toHaveBeenCalledWith("Sueldos");
    expect(toast()?.text).toBe("Se sacó «Sueldos»");
    toast()?.onUndo?.();
    expect(store.categories.value[1]).toBe("Sueldos");
    expect(api.addCategory).toHaveBeenCalledWith("Sueldos", 1);
  });

  it.each(failures)(
    "RF-GE-02: a category that is not saved (%s) is said, with «Reintentar»",
    async (kind) => {
      vi.mocked(api.addCategory).mockRejectedValueOnce(failure(kind));
      const store = await loaded();
      store.addCategory("Seguros");
      await vi.waitFor(() => expect(toast()?.text).toBe("No se pudieron guardar las categorías"));
      expect(store.categories.value).toContain("Seguros");
      expect(await toast()?.failure?.onRetry()).toBe(true);
    },
  );
});
