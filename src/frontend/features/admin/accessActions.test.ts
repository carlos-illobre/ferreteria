// The store of Administración, who may sign in and the categories of fixed costs (CU-01 RF-US-01 RF-US-11, CU-02
// RF-RE-03): each change shows at once, is saved and can be undone; what fails to save is said.
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { accessActions } from "./accessActions";
import type { AdminStore } from "./AdminContext";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { createUserAccess } from "./createUserAccess";
import { exampleActions } from "./exampleActions";
import { paramActions } from "./paramActions";
import { shopHoursActions } from "./shopHoursActions";
import { userRoleActions } from "./userRoleActions";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<AdminStore> => {
  const admin = createAdmin(await api.getAdminData());
  return {
    ...admin,
    ...paramActions(admin),
    ...shopHoursActions(admin),
    ...accessActions(admin),
    ...exampleActions(admin),
    ...userRoleActions(admin),
    userAccess: createUserAccess(admin),
  };
};
const emails = (store: AdminStore): string[] => store.users.value.map(({ email }) => email);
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
    expect(api.addUser).toHaveBeenCalledWith("nuevo@example.com", expect.any(String));
    expect(lastToast()).toMatchObject({ text: "Se autorizó a nuevo@example.com", isOk: true });
    lastToast()?.onUndo?.();
    expect(emails(store)).not.toContain("nuevo@example.com");
    expect(api.removeUser).toHaveBeenCalledWith("nuevo@example.com", expect.any(String));
  });

  it("RF-US-38: one just authorized can be looked at once the server gave its id; «Deshacer» still removes it", async () => {
    const store = await loaded();
    vi.mocked(api.addUser).mockResolvedValueOnce([
      { email: "nuevo@example.com", lastSeen: "Nunca entró", id: "new-one" },
    ]);
    store.addUser("nuevo@example.com");
    expect(store.users.value.at(-1)?.id).toBeUndefined();
    await vi.waitFor(() => expect(store.users.value.at(-1)?.id).toBe("new-one"));
    expect(store.users.value[1]?.id).toBe("mock-user-2");
    lastToast()?.onUndo?.();
    expect(emails(store)).not.toContain("nuevo@example.com");
  });

  it("RF-US-34: without an «@» it is a Gmail account; with one, what was written, even when it looks mistyped", async () => {
    const store = await loaded();
    expect(store.addUser(" usuario8 ")).toBe(true);
    expect(store.addUser("usuario9@gmial.com")).toBe(true);
    expect(emails(store).slice(-2)).toEqual(["usuario8@gmail.com", "usuario9@gmial.com"]);
  });

  it.each(["", "usuario8@", "usuario 8"])(
    "RF-US-01: «%s», no address, is said and nothing is saved",
    async (typed) => {
      const store = await loaded();
      expect(store.addUser(typed)).toBe(false);
      expect(lastToast()?.text).toBe("Escribí un correo completo");
      expect(api.addUser).not.toHaveBeenCalled();
    },
  );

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
    expect(api.removeUser).toHaveBeenCalledWith("usuario2@ejemplo.com", expect.any(String));
    expect(lastToast()?.text).toBe("Se quitó a usuario2@ejemplo.com");
    lastToast()?.onUndo?.();
    expect(emails(store)[1]).toBe("usuario2@ejemplo.com");
    expect(api.addUser).toHaveBeenCalledWith("usuario2@ejemplo.com", expect.any(String));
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
      vi.mocked(api.removeUser).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.removeUser("usuario2@ejemplo.com");
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo guardar quién puede entrar"));
      expect(emails(store)).not.toContain("usuario2@ejemplo.com");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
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
    expect(vi.mocked(api.addCategory).mock.calls).toEqual([["Seguros", 5, expect.any(String)]]);
  });

  it("RF-RE-03: one taken out is saved; «Deshacer» puts it back at its place", async () => {
    const store = await loaded();
    store.removeCategory("Sueldos");
    expect(store.categories.value).not.toContain("Sueldos");
    expect(api.removeCategory).toHaveBeenCalledWith("Sueldos", expect.any(String));
    expect(lastToast()?.text).toBe("Se sacó «Sueldos»");
    lastToast()?.onUndo?.();
    expect(store.categories.value[1]).toBe("Sueldos");
    expect(api.addCategory).toHaveBeenCalledWith("Sueldos", 1, expect.any(String));
  });

  it.each(failures)(
    "RF-GE-02: a category that is not saved (%s) is said, with «Reintentar»",
    async (kind) => {
      vi.mocked(api.addCategory).mockRejectedValueOnce(httpFailure(kind));
      const store = await loaded();
      store.addCategory("Seguros");
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudieron guardar las categorías"));
      expect(store.categories.value).toContain("Seguros");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
    },
  );
});
