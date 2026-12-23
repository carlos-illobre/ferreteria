// The roles of each person in Administración (CU-19 RF-US-18, RF-US-27; RF-GE-02): they change on screen at once and
// are saved one role at a time, and «Se guardaron» is said once they are; what fails to save is said, and
// «Reintentar» saves it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { createAdmin, type Admin } from "./createAdmin";
import { userRoleActions, type UserRoleActions } from "./userRoleActions";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<Admin & UserRoleActions> => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...userRoleActions(admin) };
};
const rolesOf = (store: Admin, email: string): string[] | undefined =>
  store.users.value.find((user) => user.email === email)?.roles;
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));
const stepsSent = (): unknown =>
  vi.mocked(api.saveRoleSteps).mock.calls.map(([email, steps]) => [email, steps]);

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("the roles of a person", () => {
  it("RF-US-18, RF-US-27: they show at once and each role taken or given is saved on its own, taken first", async () => {
    const store = await loaded();
    store.saveUserRoles("usuario3@ejemplo.com", ["mostrador", "encargado"]);
    expect(rolesOf(store, "usuario3@ejemplo.com")).toEqual(["mostrador", "encargado"]);
    await settled();
    expect(stepsSent()).toEqual([
      [
        "usuario3@ejemplo.com",
        [
          { roleId: "deposito", isGiven: false },
          { roleId: "encargado", isGiven: true },
        ],
      ],
    ]);
    expect(lastToast()).toMatchObject({ text: "Se guardaron los roles de usuario3@ejemplo.com", isOk: true });
  });

  it("RF-US-29 (audit UI-6): «Se guardaron» shows only once the server saved them", async () => {
    const store = await loaded();
    let saved: () => void = () => undefined;
    vi.mocked(api.saveRoleSteps).mockReturnValueOnce(new Promise((resolve) => (saved = resolve)));
    store.saveUserRoles("usuario3@ejemplo.com", ["mostrador", "encargado"]);
    await settled();
    expect(lastToast()).toBeUndefined();
    saved();
    await settled();
    expect(lastToast()?.text).toBe("Se guardaron los roles de usuario3@ejemplo.com");
  });

  it("RF-US-18: one's own roles say so", async () => {
    const store = await loaded();
    store.saveUserRoles("usuario1@ejemplo.com", ["superAdmin", "admin"]);
    await settled();
    expect(lastToast()?.text).toBe("Se guardaron tus roles");
  });

  it("CU-19: someone listed before the server sent roles gets the ones ticked", async () => {
    const store = await loaded();
    store.users.value = [{ email: "nuevo@ejemplo.com", lastSeen: "Nunca entró" }];
    store.saveUserRoles("nuevo@ejemplo.com", ["mostrador"]);
    await settled();
    expect(stepsSent()).toEqual([["nuevo@ejemplo.com", [{ roleId: "mostrador", isGiven: true }]]]);
  });

  it("CU-19: someone no longer listed changes nothing", async () => {
    const store = await loaded();
    store.saveUserRoles("nadie@ejemplo.com", ["mostrador"]);
    expect(api.saveRoleSteps).not.toHaveBeenCalled();
    expect(lastToast()).toBeUndefined();
  });

  // Each case gives another role: the mock server keeps what was given before.
  it.each<[HttpErrorKind, string]>([
    ["saveFailed", "deposito"],
    ["sessionExpired", "encargado"],
    ["offline", "admin"],
  ])("RF-GE-02: when it fails (%s) it stays on screen until «Reintentar» saves it", async (kind, roleId) => {
    const store = await loaded();
    vi.mocked(api.saveRoleSteps).mockRejectedValueOnce(httpFailure(kind));
    store.saveUserRoles("usuario2@ejemplo.com", ["mostrador", roleId]);
    await settled();
    expect(rolesOf(store, "usuario2@ejemplo.com")).toEqual(["mostrador", roleId]);
    const failure = lastToast();
    expect(failure?.text).toBe("No se pudieron guardar los roles");
    expect(await failure?.failure?.onRetry()).toBe(true);
    expect(api.saveRoleSteps).toHaveBeenCalledTimes(2);
    // «Reintentar» says it saved by itself: no second notice.
    expect(lastToast()).toBe(failure);
  });
});
