// CU-19 RF-US-36 RF-US-24 RF-US-27 RF-GE-02: a role given or taken in Roles that cannot be saved, and one's own.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { mockUserRoles } from "@domain/mocks/roles";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { createRoles } from "./createRoles";
import { holdersFixture } from "./mocks/holdersFixture";

vi.mock("./mocks/api", { spy: true });

const { YOU, SELLER, STOCK, loaded, personIn, holders, take, settled, refusal, start } = holdersFixture;

beforeEach(start);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
  myPermissions.value = null;
});

describe("when it cannot be saved", () => {
  it("RF-GE-02: it stays on screen until «Reintentar» saves it", async () => {
    const store = await loaded("deposito");
    vi.mocked(api.giveRole).mockRejectedValueOnce(httpFailure("offline"));
    store.give(personIn(store, SELLER));
    await settled();
    const failure = lastToast();
    expect([holders(store), failure?.text]).toEqual([[SELLER, STOCK], "No se pudieron guardar los roles"]);
    expect(await failure?.failure?.onRetry()).toBe(true);
    expect(lastToast()).toBe(failure);
  });

  it.each(["user_not_found", "too_many_user_roles", "no_permission", "not_own_permission"])(
    "RF-US-27: refused because someone changed something (%s), everything shows as it is now",
    async (code) => {
      const store = await loaded("deposito");
      vi.mocked(api.giveRole).mockRejectedValueOnce(refusal(code));
      store.give(personIn(store, SELLER));
      await settled();
      expect([holders(store), store.openId.value]).toEqual([[STOCK], "deposito"]);
      expect(lastToast()?.text).toBe("No se hizo: alguien cambió algo mientras tanto. Mirá cómo quedó.");
    },
  );

  it("RF-US-27: a role deleted meanwhile closes", async () => {
    const store = await loaded("deposito");
    store.isPageOpen.value = true;
    const { roles } = await api.getRolesData();
    vi.mocked(api.giveRole).mockRejectedValueOnce(refusal("role_not_found", 404));
    vi.mocked(api.getRolesData).mockResolvedValueOnce({ roles: roles.filter(({ id }) => id !== "deposito") });
    store.give(personIn(store, SELLER));
    await settled();
    expect([store.isPageOpen.value, store.openId.value, store.users.value]).toEqual([
      false,
      "encargado",
      null,
    ]);
  });

  it("RF-GE-13: what was begun to edit meanwhile is not lost", async () => {
    const store = await loaded("deposito");
    vi.mocked(api.giveRole).mockRejectedValueOnce(refusal("user_not_found", 404));
    store.give(personIn(store, SELLER));
    store.setDescription("Sin guardar");
    await settled();
    expect([store.draft.value.description, holders(store)]).toEqual(["Sin guardar", [STOCK]]);
  });

  it("RF-US-24: whoever stopped seeing the people meanwhile still sees nobody once it is saved", async () => {
    const store = await loaded("deposito");
    store.give({ email: SELLER, lastSeen: "Hoy" });
    store.users.value = null;
    await settled();
    expect([store.users.value, lastToast()?.text]).toEqual([null, `Se le dio «Depósito» a ${SELLER}`]);
  });

  it("RF-GE-02: «Reintentar» refused because someone changed something does not say it saved", async () => {
    const store = await loaded("deposito");
    vi.mocked(api.giveRole)
      .mockRejectedValueOnce(httpFailure("offline"))
      .mockRejectedValueOnce(refusal("user_not_found", 404));
    store.give(personIn(store, SELLER));
    await settled();
    expect(await lastToast()?.failure?.onRetry()).toBe(false);
    expect(holders(store)).toEqual([STOCK]);
  });
});

describe("one's own roles", () => {
  it("RF-US-24: what one may do changes, so the screen opens again with the same role", async () => {
    myPermissions.value = new Set(["users.rolesSelf", "roles.manage", "sell.charge"]);
    const store = await loaded();
    store.isPageOpen.value = true;
    store.give(personIn(store, YOU));
    await settled();
    const again = createRoles(await api.getRolesData());
    expect([again.openId.value, again.isPageOpen.value]).toEqual(["mostrador", true]);
    // Only that once.
    expect(createRoles(await api.getRolesData()).openId.value).toBe("deposito");
  });

  it("RF-US-24: taking a role that others of one's own cover changes nothing, and nothing is kept", async () => {
    mockUserRoles[YOU] = ["encargado", "mostrador"];
    const store = await loaded();
    take(store, YOU);
    await settled();
    expect(lastToast()?.text).toBe("Te quitaste el rol «Mostrador»");
    expect(createRoles(await api.getRolesData()).openId.value).toBe("deposito");
  });
});
