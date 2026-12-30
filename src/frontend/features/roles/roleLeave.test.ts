// RF-GE-13: going to another role, to a new one or back to the list with unsaved changes asks first.
import { afterEach, expect, it, vi } from "vitest";
import { leaveGuard } from "@lib/router/leaveGuard";
import * as api from "./api";
import { createRoles, NEW_ROLE } from "./createRoles";
import { roleActions } from "./roleActions";
import type { RolesStore } from "./RolesContext";

vi.mock("./mocks/api", { spy: true });

let takeBack = (): void => undefined;
afterEach(() => takeBack());

// The screen says what it has not saved (RolesScreen).
const loaded = async (): Promise<RolesStore> => {
  const roles = createRoles(await api.getRolesData());
  takeBack = leaveGuard.declare(() => roles.isDirty.value);
  return { ...roles, ...roleActions(roles) };
};
const otherThan = (store: RolesStore): string =>
  store.roles.value.find(({ id, fixed }) => !fixed && id !== store.openId.value)?.id ?? "";

it("RF-GE-13: without changes, another role opens at once", async () => {
  const store = await loaded();
  const other = otherThan(store);
  store.choose(other);
  expect([leaveGuard.asking.value, store.openId.value]).toEqual([null, other]);
});

it("RF-GE-13: with changes it asks: staying keeps them, discarding opens the other", async () => {
  const store = await loaded();
  const [first, other] = [store.openId.value, otherThan(store)];
  store.setDescription("Sin guardar");
  store.choose(other);
  expect([leaveGuard.asking.value !== null, store.openId.value]).toEqual([true, first]);
  leaveGuard.stay();
  expect([leaveGuard.asking.value, store.draft.value.description]).toEqual([null, "Sin guardar"]);
  store.choose(other);
  leaveGuard.discard();
  expect([leaveGuard.asking.value, store.openId.value, store.isDirty.value]).toEqual([null, other, false]);
});

it("RF-GE-13: choosing the role that is open loses nothing and asks nothing", async () => {
  const store = await loaded();
  store.setDescription("Sin guardar");
  store.choose(store.openId.value);
  expect([leaveGuard.asking.value, store.draft.value.description]).toEqual([null, "Sin guardar"]);
});

it("RF-GE-13: «Nuevo rol» with changes asks too", async () => {
  const store = await loaded();
  store.setDescription("Sin guardar");
  store.startNew();
  expect(store.openId.value).not.toBe(NEW_ROLE);
  leaveGuard.discard();
  expect([store.openId.value, store.isDirty.value]).toEqual([NEW_ROLE, false]);
});

it("RF-GE-13: on the phone, back to the list asks; the page closes only when they are discarded", async () => {
  const store = await loaded();
  store.isPageOpen.value = true;
  store.setDescription("Sin guardar");
  store.closePage();
  expect(store.isPageOpen.value).toBe(true);
  leaveGuard.discard();
  expect([store.isPageOpen.value, store.isDirty.value]).toEqual([false, false]);
  leaveGuard.discard();
  store.isPageOpen.value = true;
  store.closePage();
  expect([store.isPageOpen.value, leaveGuard.asking.value]).toEqual([false, null]);
});
