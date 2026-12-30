// CU-19 RF-US-36: who has a role, giving it and taking it away in Roles, with the rules of Administración.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import type { AuthorizedUser } from "@shared/admin/types";
import { roleLimits } from "@shared/roles/roleLimits";
import * as api from "./api";
import { lostPermissions } from "./lostPermissions";
import { holdersFixture } from "./mocks/holdersFixture";
import { roleCandidates } from "./roleCandidates";

vi.mock("./mocks/api", { spy: true });

const { YOU, SELLER, STOCK, loaded, personIn, opened, holders, take, settled, start } = holdersFixture;

// As app/main.tsx sets it at start (ADR-0055 §2).
toastSettings.isCancelled = isCancelledRequest;

beforeEach(start);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
  myPermissions.value = null;
});

describe("who has the open role", () => {
  it("RF-US-36: its people, and those of another role when it opens", async () => {
    const store = await loaded();
    expect(holders(store)).toEqual([SELLER, STOCK]);
    store.choose("deposito");
    expect(holders(store)).toEqual([STOCK]);
  });

  it("RF-US-36, ADR-0047 §3: with «Roles» alone the server sends nobody, and nobody shows", async () => {
    myPermissions.value = new Set(["roles.manage"]);
    const store = await loaded();
    expect([store.users.value, holders(store), opened(store).people]).toEqual([null, [], 2]);
  });
});

describe("giving it", () => {
  it("RF-US-36 RF-US-18: it shows at once with its count, goes by Administración's route and is said once saved", async () => {
    const store = await loaded("deposito");
    store.isGiving.value = true;
    store.give(personIn(store, SELLER));
    expect([holders(store), opened(store).people, store.isGiving.value]).toEqual([[SELLER, STOCK], 2, false]);
    expect(lastToast()).toBeUndefined();
    await settled();
    expect(vi.mocked(api.giveRole).mock.calls[0]?.[0]).toEqual({ email: SELLER, roleId: "deposito" });
    expect(lastToast()).toMatchObject({ text: `Se le dio «Depósito» a ${SELLER}`, isOk: true });
  });

  it("RF-US-27: the answer brings what someone else changed of that person meanwhile", async () => {
    const store = await loaded("deposito");
    vi.mocked(api.giveRole).mockResolvedValueOnce({ roles: ["deposito", "encargado"] });
    store.give(personIn(store, SELLER));
    await settled();
    expect(personIn(store, SELLER).roles).toEqual(["deposito", "encargado"]);
  });

  it("RF-US-36: someone listed without roles gets their first one", async () => {
    const store = await loaded("deposito");
    store.users.value = [{ email: SELLER, lastSeen: "Nunca entró" }];
    store.give(personIn(store, SELLER));
    expect(personIn(store, SELLER).roles).toEqual(["deposito"]);
    await settled();
  });

  it("ADR-0047 §2: given to an Administrador, only who may change their roles changes it from then on", async () => {
    const store = await loaded();
    store.give(personIn(store, YOU));
    expect(opened(store).isHeldByAdmin).toBe(true);
    await settled();
    expect(lastToast()?.text).toBe("Te diste el rol «Mostrador»");
    take(store, YOU);
    expect(opened(store).isHeldByAdmin).toBeUndefined();
  });

  it("RF-US-36: only to those who lack it, are not at the limit of roles and may be given it", async () => {
    const store = await loaded("deposito");
    const emails = (users: AuthorizedUser[]): string[] => users.map(({ email }) => email);
    const full = {
      email: "lleno@ejemplo.com",
      lastSeen: "Hoy",
      roles: Array<string>(roleLimits.perPerson).fill("x"),
    };
    const bare = { email: "nuevo@ejemplo.com", lastSeen: "Nunca entró" };
    const users = [...(store.users.value ?? []).slice(0, 3), full, bare];
    expect(emails(roleCandidates(users, opened(store)))).toEqual([YOU, SELLER, bare.email]);
    // RF-US-32: without all it grants, nobody; RF-US-18: an Administrador's only with its own permission.
    myPermissions.value = new Set(["users.roles"]);
    expect(roleCandidates(users, opened(store))).toEqual([]);
    myPermissions.value = new Set(["users.roles", ...opened(store).permissions]);
    const others = users.map((user) => ({ ...user, isYou: false }));
    expect(emails(roleCandidates(others, opened(store)))).toEqual([SELLER, bare.email]);
  });
});

describe("taking it away", () => {
  it("RF-US-36: once accepted, the person loses it and it is said", async () => {
    const store = await loaded();
    take(store, SELLER);
    expect([holders(store), store.taking.value]).toEqual([[STOCK], null]);
    await settled();
    expect(vi.mocked(api.takeRole).mock.calls[0]?.[0]).toEqual({ email: SELLER, roleId: "mostrador" });
    expect(lastToast()?.text).toBe(`Se le quitó «Mostrador» a ${SELLER}`);
  });

  it("RF-US-36: it says what no other role of theirs gives", async () => {
    const store = await loaded();
    const lost = (email: string): string[] => lostPermissions(store, personIn(store, email), opened(store));
    expect(lost(SELLER)).toContain("Ver productos");
    expect(lost(STOCK)).toContain("Vender");
    expect(lost(STOCK)).not.toContain("Ver productos");
    expect(lost(YOU)).toEqual([]);
  });

  it("RF-US-29: not confirming who acts puts it back, without a notice", async () => {
    const store = await loaded("admin");
    vi.mocked(api.takeRole).mockRejectedValueOnce(httpFailure("cancelled"));
    take(store, YOU);
    expect(holders(store)).toEqual([]);
    await settled();
    expect([holders(store), lastToast()]).toEqual([[YOU], undefined]);
  });

  it("RF-US-36: with nobody or no role chosen, nothing is done", async () => {
    const store = await loaded();
    store.confirmTake();
    store.startNew();
    store.give(personIn(store, SELLER));
    await settled();
    expect([vi.mocked(api.takeRole).mock.calls, vi.mocked(api.giveRole).mock.calls]).toEqual([[], []]);
  });
});
