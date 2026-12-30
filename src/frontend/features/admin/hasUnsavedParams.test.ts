// RF-GE-13: what Administración would lose if the person left.
import { expect, it } from "vitest";
import * as api from "./api";
import { createAdmin } from "./createAdmin";
import { hasUnsavedParams } from "./hasUnsavedParams";

it("RF-GE-13: a typed value counts, also one that can not be saved as it is; nothing typed does not", async () => {
  const data = await api.getAdminData();
  const store = createAdmin(data);
  const { typed } = store;
  const before = typed.value;
  const id = store.cells[0]?.id ?? "markup1";
  expect(hasUnsavedParams(store)).toBe(false);
  typed.value = { ...before, [id]: "351" };
  expect(hasUnsavedParams(store)).toBe(true);
  typed.value = { ...before, [id]: "no es un número" };
  expect([store.pendingCount.value, hasUnsavedParams(store)]).toEqual([0, true]);
  typed.value = before;
  expect(hasUnsavedParams(store)).toBe(false);
});

it("RF-GE-13: without the public data loaded, nor whoever may not change the parameters, nothing to lose", async () => {
  const data = await api.getAdminData();
  expect(hasUnsavedParams(createAdmin({ ...data, publicData: { contactEmail: "" } }))).toBe(false);
  expect(hasUnsavedParams(createAdmin({ users: data.users ?? [] }))).toBe(false);
});
