// RF-GE-13: going to another role, to a new one or back to the list with unsaved changes asks first.
import { expect, it, vi } from "vitest";
import * as api from "./api";
import { createRoles, NEW_ROLE } from "./createRoles";
import { roleActions } from "./roleActions";
import type { RolesStore } from "./RolesContext";

vi.mock("./mocks/api", { spy: true });

const loaded = async (): Promise<RolesStore> => {
  const roles = createRoles(await api.getRolesData());
  return { ...roles, ...roleActions(roles) };
};
const otherThan = (store: RolesStore): string =>
  store.roles.value.find(({ id, fixed }) => !fixed && id !== store.openId.value)?.id ?? "";

it("RF-GE-13: without changes, another role opens at once", async () => {
  const store = await loaded();
  const other = otherThan(store);
  store.choose(other);
  expect([store.leaving.value, store.openId.value]).toEqual([null, other]);
});

it("RF-GE-13: with changes it asks: staying keeps them, discarding opens the other", async () => {
  const store = await loaded();
  const [first, other] = [store.openId.value, otherThan(store)];
  store.setDescription("Sin guardar");
  store.choose(other);
  expect([store.leaving.value !== null, store.openId.value]).toEqual([true, first]);
  store.stay();
  expect([store.leaving.value, store.draft.value.description]).toEqual([null, "Sin guardar"]);
  store.choose(other);
  store.confirmLeave();
  expect([store.leaving.value, store.openId.value, store.isDirty.value]).toEqual([null, other, false]);
});

it("RF-GE-13: choosing the role that is open loses nothing and asks nothing", async () => {
  const store = await loaded();
  store.setDescription("Sin guardar");
  store.choose(store.openId.value);
  expect([store.leaving.value, store.draft.value.description]).toEqual([null, "Sin guardar"]);
});

it("RF-GE-13: «Nuevo rol» with changes asks too", async () => {
  const store = await loaded();
  store.setDescription("Sin guardar");
  store.startNew();
  expect(store.openId.value).not.toBe(NEW_ROLE);
  store.confirmLeave();
  expect([store.openId.value, store.isDirty.value]).toEqual([NEW_ROLE, false]);
});

it("RF-GE-13: on the phone, back to the list asks; the page closes only when they are discarded", async () => {
  const store = await loaded();
  store.isPageOpen.value = true;
  store.setDescription("Sin guardar");
  store.closePage();
  expect(store.isPageOpen.value).toBe(true);
  store.confirmLeave();
  expect([store.isPageOpen.value, store.isDirty.value]).toEqual([false, false]);
  store.confirmLeave();
  store.isPageOpen.value = true;
  store.closePage();
  expect([store.isPageOpen.value, store.leaving.value]).toEqual([false, null]);
});
