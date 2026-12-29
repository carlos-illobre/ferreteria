// The store of Roles (CU-19 RF-US-25 RF-US-27): deleting a role, said before, and what the server answers.
import { afterEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Role } from "@shared/roles/types";
import * as api from "./api";
import { createRoles } from "./createRoles";
import { roleActions } from "./roleActions";
import type { RolesStore } from "./RolesContext";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<RolesStore> => {
  const roles = createRoles(await api.getRolesData());
  return { ...roles, ...roleActions(roles) };
};
const names = (store: RolesStore): string[] => store.listed.value.map(({ name }) => name);
const roleOf = (store: RolesStore, id: string): Role => {
  const role = store.roles.value.find((one) => one.id === id);
  if (!role) throw new Error(id);
  return role;
};

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("deleting a role", () => {
  it("RF-US-25: asks first; once deleted, the next role opens", async () => {
    const store = await loaded();
    await store.confirmDelete();
    expect(api.deleteRole).not.toHaveBeenCalled();
    store.askDelete();
    expect(store.deleting.value?.name).toBe("Depósito");
    vi.mocked(api.deleteRole).mockResolvedValueOnce({ isChanged: false, role: roleOf(store, "deposito") });
    await store.confirmDelete();
    expect(api.deleteRole).toHaveBeenCalledWith(
      expect.objectContaining({ id: "deposito", version: 1 }),
      expect.any(String),
    );
    expect(store.deleting.value).toBeNull();
    expect(names(store)).not.toContain("Depósito");
    expect(store.opened.value?.name).toBe("Encargado");
    expect(lastToast()?.text).toBe("Se borró el rol «Depósito»");
  });

  it("RF-US-27: a role someone else changed meanwhile is not deleted: it shows as it is now", async () => {
    const store = await loaded();
    store.askDelete();
    const now = { ...roleOf(store, "deposito"), version: 2 };
    vi.mocked(api.deleteRole).mockResolvedValueOnce({ isChanged: true, role: now });
    await store.confirmDelete();
    expect(names(store)).toContain("Depósito");
    expect(store.wasChanged.value).toBe(true);
    expect(store.draft.value.version).toBe(2);
  });
});
