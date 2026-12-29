// The store of Roles (CU-19 RF-US-16 RF-US-17 RF-US-25 RF-US-26 RF-US-27): the list, the open role, its edition and
// what saving or deleting it answers; what fails to save is said.
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Role } from "@shared/roles/types";
import { securityLimits } from "@shared/security/securityLimits";
import * as api from "./api";
import { createRoles, firstOpen, NEW_ROLE } from "./createRoles";
import { roleActions } from "./roleActions";
import { RolesContext, type RolesStore } from "./RolesContext";
import { useRoles } from "./useRoles";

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

describe("the list", () => {
  it("CU-19: every piece of the screen reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useRoles, (inner) => h(RolesContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("RF-US-17: the two fixed roles first, then the rest by name; the first of the business opens", async () => {
    const store = await loaded();
    expect(names(store)).toEqual([
      "SuperAdministrador",
      "Administrador",
      "Depósito",
      "Encargado",
      "Mostrador",
    ]);
    expect(store.opened.value?.name).toBe("Depósito");
    expect(store.isAtMax.value).toBe(false);
  });

  it("RF-US-17: with only the fixed roles Administrador opens; with none, a new one", async () => {
    const { roles } = await api.getRolesData();
    expect(firstOpen(roles.filter((role) => role.fixed))).toBe("admin");
    expect(firstOpen([])).toBe(NEW_ROLE);
    const empty = createRoles({ roles: [] });
    expect(empty.opened.value).toBeNull();
    expect(empty.isDirty.value).toBe(false);
  });

  it("RF-US-26, RF-CF-17: at securityLimits.roles roles no more can be made", async () => {
    const data = await api.getRolesData();
    const many = Array.from(
      { length: securityLimits.roles },
      (_, index) => ({ ...data.roles[2], id: `r${index}`, name: `R${index}` }) as Role,
    );
    expect(createRoles({ ...data, roles: many }).isAtMax.value).toBe(true);
  });
});

describe("editing a role", () => {
  it("RF-US-16: what changes is pending until saved or discarded", async () => {
    const store = await loaded();
    store.open("mostrador");
    expect(store.isDirty.value).toBe(false);
    store.setDescription("Otra");
    expect(store.isDirty.value).toBe(true);
    store.discard();
    store.setName("Caja");
    expect(store.isDirty.value).toBe(true);
    store.discard();
    store.toggle("sales.void", true);
    expect(store.draft.value.permissions).toContain("sales.void");
    expect(store.isDirty.value).toBe(true);
    store.toggle("sales.void", false);
    expect(store.isDirty.value).toBe(false);
    store.toggle("sell.charge", false);
    store.toggle("reports.view", true);
    expect(store.isDirty.value).toBe(true);
  });

  it("RF-US-16: a new role needs a name; typing clears what was said", async () => {
    const store = await loaded();
    store.startNew();
    expect(store.opened.value).toBeNull();
    await store.save();
    expect(store.nameProblem.value).toBe("Escribí un nombre para el rol.");
    expect(api.saveRole).not.toHaveBeenCalled();
    store.setName("Caja");
    expect(store.nameProblem.value).toBeNull();
  });

  it("RF-US-16: a new role is saved, shows in the list and stays open", async () => {
    const store = await loaded();
    store.startNew();
    store.setName("  Caja ");
    store.toggle("cash.manage", true);
    const saved: Role = {
      id: "caja",
      name: "Caja",
      description: "",
      permissions: ["cash.manage", "sales.view"],
      people: 0,
      version: 1,
    };
    vi.mocked(api.saveRole).mockResolvedValueOnce({ isChanged: false, role: saved });
    await store.save();
    expect(api.saveRole).toHaveBeenCalledWith(
      expect.objectContaining({ id: null, name: "Caja" }),
      expect.any(String),
    );
    expect(names(store)).toContain("Caja");
    expect(store.opened.value).toEqual(saved);
    expect(lastToast()).toMatchObject({ text: "Se guardó el rol «Caja»", isOk: true });
  });

  it("RF-US-27: a role someone else changed meanwhile shows as it is now, with the notice", async () => {
    const store = await loaded();
    store.toggle("sell.charge", true);
    const now = { ...roleOf(store, "deposito"), description: "Cambiado", version: 2 };
    vi.mocked(api.saveRole).mockResolvedValueOnce({ isChanged: true, role: now });
    await store.save();
    expect(store.wasChanged.value).toBe(true);
    expect(store.draft.value).toMatchObject({ description: "Cambiado", version: 2 });
    expect(store.draft.value.permissions).not.toContain("sell.charge");
  });

  it("RF-US-27: a role someone else deleted meanwhile goes away, and a notice says so", async () => {
    const store = await loaded();
    store.isPageOpen.value = true;
    store.setDescription("Otra");
    vi.mocked(api.saveRole).mockResolvedValueOnce({ isChanged: true, role: null });
    await store.save();
    expect(names(store)).not.toContain("Depósito");
    expect(store.opened.value?.name).toBe("Encargado");
    expect(store.isPageOpen.value).toBe(false);
    expect(lastToast()?.text).toBe("Alguien borró este rol mientras lo editabas");
  });

  it("RF-GE-02: a save that fails stays on screen until «Reintentar»", async () => {
    const store = await loaded();
    store.setDescription("Otra");
    vi.mocked(api.saveRole).mockRejectedValueOnce(httpFailure("saveFailed"));
    await store.save();
    expect(store.isSaving.value).toBe(false);
    expect(store.draft.value.description).toBe("Otra");
    const failure = lastToast()?.failure;
    expect(lastToast()?.text).toBe("No se pudo guardar el rol");
    vi.mocked(api.saveRole).mockResolvedValueOnce({
      isChanged: false,
      role: { ...roleOf(store, "deposito"), description: "Otra" },
    });
    expect(await failure?.onRetry()).toBe(true);
    expect(roleOf(store, "deposito").description).toBe("Otra");
  });
});
