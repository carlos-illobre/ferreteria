// RF-US-29 in Administración: when the person chooses not to confirm who acts, nothing was done and nothing failed.
// The screen goes back to how it was, quietly: no «Se quitó…» or «Se guardaron…», no «No se pudo guardar…».
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { accessActions } from "./accessActions";
import * as api from "./api";
import { createAdmin, type Admin } from "./createAdmin";
import { userRoleActions } from "./userRoleActions";

vi.mock("./mocks/api", { spy: true });
// As app/main.tsx sets it at start (ADR-0055 §2).
toastSettings.isCancelled = isCancelledRequest;

const loaded = async (): Promise<
  Admin & ReturnType<typeof accessActions> & ReturnType<typeof userRoleActions>
> => {
  const admin = createAdmin(await api.getAdminData());
  return { ...admin, ...accessActions(admin), ...userRoleActions(admin) };
};
const rolesOf = (store: Admin, email: string): string[] =>
  store.users.value.find((user) => user.email === email)?.roles ?? [];
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("not confirming who acts (RF-US-29)", () => {
  it("RF-US-29: an account removed comes back to its place, with no toast left", async () => {
    vi.mocked(api.removeUser).mockRejectedValueOnce(httpFailure("cancelled"));
    const store = await loaded();
    const before = store.users.value;
    store.removeUser("usuario2@ejemplo.com");
    await settled();
    expect(store.users.value).toEqual(before);
    expect(toastList.value).toEqual([]);
    expect(api.addUser).not.toHaveBeenCalled();
  });

  it("RF-US-29: the roles show what was saved before the role not confirmed, with no toast left", async () => {
    const store = await loaded();
    const had = rolesOf(store, "usuario2@ejemplo.com");
    const [taken = "", ...kept] = had;
    vi.mocked(api.saveRoleSteps).mockImplementationOnce(async (_email, steps, onSaved) => {
      onSaved(steps[0]?.roleId ?? "");
      throw httpFailure("cancelled");
    });
    store.saveUserRoles("usuario2@ejemplo.com", [...kept, "admin"]);
    await settled();
    expect(api.saveRoleSteps).toHaveBeenCalledWith(
      "usuario2@ejemplo.com",
      [
        { roleId: taken, isGiven: false },
        { roleId: "admin", isGiven: true },
      ],
      expect.any(Function),
    );
    expect(rolesOf(store, "usuario2@ejemplo.com")).toEqual(kept);
    expect(toastList.value).toEqual([]);
  });
});
