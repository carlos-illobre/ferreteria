// Tests only: the store of Roles with its invented people, for the tests of who has a role (RF-US-36).
import { HttpError } from "@lib/http/HttpError";
import { mockUserRoles } from "@domain/mocks/roles";
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";
import * as api from "../api";
import { createRoles } from "../createRoles";
import { keptOpening } from "../keptOpening";
import { roleActions } from "../roleActions";
import type { RolesStore } from "../RolesContext";

const [YOU, SELLER, STOCK] = [
  "usuario1@ejemplo.com",
  "usuario2@ejemplo.com",
  "usuario3@ejemplo.com",
] as const;
const loaded = async (openId = "mostrador"): Promise<RolesStore> => {
  const roles = createRoles(await api.getRolesData());
  const store = { ...roles, ...roleActions(roles) };
  store.open(openId);
  return store;
};
const personIn = (store: RolesStore, email: string): AuthorizedUser => {
  const user = store.users.value?.find((one) => one.email === email);
  if (!user) throw new Error(email);
  return user;
};
const opened = (store: RolesStore): Role => {
  if (!store.opened.value) throw new Error("no role");
  return store.opened.value;
};
const holders = (store: RolesStore): string[] => store.holders.value.map(({ email }) => email);
const take = (store: RolesStore, email: string): void => {
  store.taking.value = personIn(store, email);
  store.confirmTake();
};
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));
const refusal = (code: string, status = 409): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: code });
// Each person with the roles of the start.
const start = (): void => {
  mockUserRoles[YOU] = ["superAdmin", "admin", "encargado"];
  mockUserRoles[SELLER] = ["mostrador"];
  mockUserRoles[STOCK] = ["deposito", "mostrador"];
  keptOpening.keep(null);
};

export const holdersFixture = {
  YOU,
  SELLER,
  STOCK,
  loaded,
  personIn,
  opened,
  holders,
  take,
  settled,
  refusal,
  start,
};
