// CU-19 RF-US-38 RF-US-24: the person looked at in Usuarios: what the server said last is what shows, also when somebody else
// changes it, somebody is chosen meanwhile, they may no longer sign in, or the one looking may no longer look.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { myPermissions } from "@domain/Access/myPermissions";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import type { UserAccess } from "@shared/userAccess/types";
import * as api from "./api";
import type { AdminStore } from "./AdminContext";
import { keptPerson } from "./keptPerson";
import { loadAdmin } from "./loadAdmin";

vi.mock("./mocks/api", { spy: true });

const [SELLER, STOCK] = ["mock-user-2", "mock-user-3"] as const;
const SELLER_EMAIL = "usuario2@ejemplo.com";
const answer = (...names: string[]): UserAccess => ({
  name: null,
  roles: names.map((name) => ({ id: name.toLowerCase(), name })),
  can: names.length ? [{ id: "sell.charge", roleIds: names.map((name) => name.toLowerCase()) }] : [],
});
const refusal = (code: string, status: number): HttpError =>
  new HttpError({ kind: "loadFailed", status, code, message: code });
const opened = async (id: string = SELLER): Promise<AdminStore> => {
  const store = await loadAdmin();
  store.userAccess.open(id);
  await store.userAccess.refresh();
  return store;
};
const rolesInList = (store: AdminStore, id: string): string[] | undefined =>
  store.users.value.find((user) => user.id === id)?.roles;

beforeEach(() => {
  loadFailure.value = null;
});
afterEach(() => {
  vi.clearAllMocks();
  myPermissions.value = null;
  keptPerson.leave(null, true);
});

describe("the person looked at", () => {
  it("RF-US-38: nobody until somebody is chosen; then, what the server says they can do", async () => {
    const store = await loadAdmin();
    expect(store.userAccess.opened.value).toBeNull();
    expect(await store.userAccess.refresh()).toBe(true);
    expect(api.getUserAccess).not.toHaveBeenCalled();
    store.userAccess.open(SELLER);
    expect(store.userAccess.opened.value?.email).toBe(SELLER_EMAIL);
    expect(store.userAccess.access.value).toBeUndefined();
    await store.userAccess.refresh();
    expect(store.userAccess.access.value?.roles).toEqual([{ id: "mostrador", name: "Mostrador" }]);
  });

  it("RF-US-38: choosing them again keeps what shows; closing leaves nobody, and the filter stays for the next", async () => {
    const store = await opened();
    store.userAccess.filter.value = "cannot";
    store.userAccess.open(SELLER);
    expect(store.userAccess.access.value).toBeDefined();
    store.userAccess.close();
    expect(store.userAccess.opened.value).toBeNull();
    expect(store.userAccess.access.value).toBeUndefined();
    store.userAccess.open(STOCK);
    expect(store.userAccess.filter.value).toBe("cannot");
  });

  it("RF-US-24: a change somebody else made shows, and the list says the same roles", async () => {
    const store = await opened();
    vi.mocked(api.getUserAccess).mockResolvedValueOnce(answer("Encargado", "Mostrador"));
    await store.userAccess.refresh();
    expect(store.userAccess.access.value?.roles).toHaveLength(2);
    expect(rolesInList(store, SELLER)).toEqual(["encargado", "mostrador"]);
    expect(rolesInList(store, STOCK)).toEqual(["deposito", "mostrador"]);
  });

  it("RF-US-38: an answer about the one before does not show under another person", async () => {
    const store = await loadAdmin();
    let late: (access: UserAccess) => void = () => undefined;
    vi.mocked(api.getUserAccess).mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
    store.userAccess.open(SELLER);
    const first = store.userAccess.refresh();
    store.userAccess.open(STOCK);
    late(answer("Encargado"));
    await first;
    expect(store.userAccess.access.value).toBeUndefined();
    expect(rolesInList(store, SELLER)).toEqual(["mostrador"]);
  });

  it("RF-US-38: a failure about the one before is not this one's", async () => {
    const store = await loadAdmin();
    let fail: (error: Error) => void = () => undefined;
    vi.mocked(api.getUserAccess).mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    store.userAccess.open(SELLER);
    const first = store.userAccess.refresh();
    store.userAccess.open(STOCK);
    fail(httpFailure("loadFailed"));
    expect(await first).toBe(false);
    expect(loadFailure.value).toBeNull();
  });

  it("RF-US-01: somebody whose access was taken away meanwhile can do nothing", async () => {
    const store = await opened();
    vi.mocked(api.getUserAccess).mockRejectedValueOnce(refusal("user_not_found", 404));
    await store.userAccess.refresh();
    expect(store.userAccess.access.value).toBeNull();
  });

  it("RF-US-11: taken out of the list from here, nobody is open", async () => {
    const store = await opened();
    store.removeUser(SELLER_EMAIL);
    expect(store.userAccess.opened.value).toBeNull();
  });

  it("RF-US-24: whoever may no longer look keeps nothing on screen", async () => {
    const store = await opened();
    vi.mocked(api.getUserAccess).mockRejectedValueOnce(refusal("no_permission", 403));
    expect(await store.userAccess.refresh()).toBe(false);
    expect(store.userAccess.opened.value).toBeNull();
    expect(store.userAccess.access.value).toBeUndefined();
    expect(loadFailure.value).toBeNull();
  });

  it("RF-GE-01: the first time, a failure is the frame's to show, and «Reintentar» brings it; later, what shows stays", async () => {
    const store = await loadAdmin();
    store.userAccess.open(SELLER);
    vi.mocked(api.getUserAccess).mockRejectedValueOnce(httpFailure("loadFailed"));
    expect(await store.userAccess.refresh()).toBe(false);
    expect(await loadFailure.value?.retry()).toBe(true);
    expect(store.userAccess.access.value).toBeDefined();
    loadFailure.value = null;
    vi.mocked(api.getUserAccess).mockRejectedValueOnce(httpFailure("offline"));
    await store.userAccess.refresh();
    expect(store.userAccess.access.value).toBeDefined();
    expect(loadFailure.value).toBeNull();
  });
});

describe("the screen opened again (RF-US-24)", () => {
  it("RF-US-38: comes back with the same person, once; not from another screen", async () => {
    keptPerson.leave(SELLER, true);
    expect((await loadAdmin()).userAccess.opened.value?.id).toBe(SELLER);
    expect((await loadAdmin()).userAccess.opened.value).toBeNull();
    keptPerson.leave(SELLER, false);
    expect((await loadAdmin()).userAccess.opened.value).toBeNull();
  });

  it("RF-US-38: with nobody if they may no longer look", async () => {
    keptPerson.leave(SELLER, true);
    myPermissions.value = new Set(["users.roles"]);
    expect((await loadAdmin()).userAccess.opened.value).toBeNull();
  });
});
