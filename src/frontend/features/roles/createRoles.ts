// CU-19 RF-US-16 RF-US-17 RF-US-26 RF-US-27: the store of Roles: every role (the two fixed ones first), the one
// open and what is being edited of it.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { roleLimits } from "@shared/roles/roleLimits";
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role, RoleEdit, RolesData } from "@shared/roles/types";
import { keptOpening, type Opening } from "./keptOpening";
import { permissionMarks, type PermissionMarks } from "./permissionMarks";

// The open «role» while a new one is being made.
export const NEW_ROLE = "new";

export interface Roles {
  roles: Signal<Role[]>;
  // RF-US-36: who may sign in, with their roles; null for whoever does not see them in Administración either.
  users: Signal<AuthorizedUser[] | null>;
  // Those who have the open role.
  holders: ReadonlySignal<AuthorizedUser[]>;
  // The person whose role is being taken away, and whether someone to give it to is being chosen.
  taking: Signal<AuthorizedUser | null>;
  isGiving: Signal<boolean>;
  // What can be marked, from the catalogue every feature declares (@shared/roles/permissionCatalog).
  marks: PermissionMarks;
  // The fixed ones first, then the rest by name.
  listed: ReadonlySignal<Role[]>;
  // The role open beside the list (computer) or in its page (phone), or NEW_ROLE.
  openId: Signal<string>;
  isPageOpen: Signal<boolean>;
  opened: ReadonlySignal<Role | null>;
  draft: Signal<RoleEdit>;
  isDirty: ReadonlySignal<boolean>;
  // RF-US-27: someone else changed (or deleted) the role while it was being edited.
  wasChanged: Signal<boolean>;
  nameProblem: Signal<string | null>;
  isSaving: Signal<boolean>;
  // The role whose deletion is being confirmed.
  deleting: Signal<Role | null>;
  // RF-US-26: no more roles can be made.
  isAtMax: ReadonlySignal<boolean>;
}

const fixedOrder = { superAdmin: 0, admin: 1 };

const byListOrder = (one: Role, other: Role): number =>
  (one.fixed ? fixedOrder[one.fixed] : 2) - (other.fixed ? fixedOrder[other.fixed] : 2) ||
  one.name.localeCompare(other.name, "es");

export const newDraft = (): RoleEdit => ({
  id: null,
  name: "",
  description: "",
  permissions: [],
  version: 0,
});

export const draftOf = (role: Role | null): RoleEdit =>
  role
    ? {
        id: role.id,
        name: role.name,
        description: role.description,
        permissions: role.permissions,
        version: role.version,
      }
    : newDraft();

const isSameDraft = (one: RoleEdit, other: RoleEdit): boolean =>
  one.name === other.name &&
  one.description === other.description &&
  one.permissions.length === other.permissions.length &&
  one.permissions.every((id) => other.permissions.includes(id));

// The first role of the business, or Administrador while there is none.
export const firstOpen = (roles: Role[]): string =>
  ([...roles].sort(byListOrder).find((role) => !role.fixed) ?? roles.find((role) => role.fixed === "admin"))
    ?.id ?? NEW_ROLE;

const holdersOf = (users: AuthorizedUser[], id: string): AuthorizedUser[] =>
  users.filter((user) => user.roles?.includes(id));

// What the screen opens with: what was open before it was loaded again, the role it was asked for, or the first one.
const openingOf = (roles: Role[], wanted: string | undefined): Opening => {
  const isListed = roles.some(({ id }) => id === wanted);
  const first = isListed
    ? { id: String(wanted), isPageOpen: true }
    : { id: firstOpen(roles), isPageOpen: false };
  return keptOpening.take(roles) ?? first;
};

export const createRoles = ({ roles, users }: RolesData, wanted?: string): Roles => {
  const all = signal(roles);
  const people = signal(users ?? null);
  const first = openingOf(roles, wanted);
  const openId = signal(first.id);
  const opened = computed(() => all.value.find((role) => role.id === openId.value) ?? null);
  const draft = signal(draftOf(opened.value));
  return {
    roles: all,
    users: people,
    holders: computed(() => holdersOf(people.value ?? [], openId.value)),
    taking: signal(null),
    isGiving: signal(false),
    marks: permissionMarks(permissionCatalog),
    listed: computed(() => [...all.value].sort(byListOrder)),
    openId,
    isPageOpen: signal(first.isPageOpen),
    opened,
    draft,
    isDirty: computed(() => !isSameDraft(draft.value, draftOf(opened.value))),
    wasChanged: signal(false),
    nameProblem: signal(null),
    isSaving: signal(false),
    deleting: signal(null),
    isAtMax: computed(() => all.value.length >= roleLimits.roles),
  };
};
