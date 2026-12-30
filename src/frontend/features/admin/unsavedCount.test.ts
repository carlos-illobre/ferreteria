// RF-GE-13: what Administración would lose if the person left.
import { expect, it } from "vitest";
import * as api from "./api";
import { loadAdmin } from "./loadAdmin";
import { createAdmin } from "./createAdmin";
import { unsavedCount } from "./unsavedCount";

it("RF-GE-13: a typed value counts, also one that can not be saved as it is; nothing typed does not", async () => {
  const store = await loadAdmin();
  expect(unsavedCount(store)).toBe(0);
  store.type("pcts0", "351");
  expect(unsavedCount(store)).toBe(1);
  store.type("late", "no es un número");
  expect([store.pendingCount.value, unsavedCount(store)]).toEqual([1, 2]);
  store.discard();
  expect(unsavedCount(store)).toBe(0);
});

it("RF-CF-04: a day that closes before it opens counts once", async () => {
  const store = await loadAdmin();
  for (let tap = 0; tap < 16; tap++) store.stepDayTime(0, "opens", 1);
  expect([store.pendingCount.value, unsavedCount(store)]).toEqual([0, 1]);
});

it("RF-GE-13: without the public data loaded, nor whoever may not change the parameters, nothing to lose", async () => {
  const data = await api.getAdminData();
  expect(unsavedCount(createAdmin({ ...data, publicData: { contactEmail: "" } }))).toBe(0);
  expect(unsavedCount(createAdmin({ users: data.users ?? [] }))).toBe(0);
});
