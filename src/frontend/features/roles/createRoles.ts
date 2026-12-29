// CU-19 RF-US-16 RF-US-17 RF-US-26 RF-US-27: the store of Roles: every role (the two fixed ones first), the one
// open and what is being edited of it.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { roleLimits } from "@shared/roles/roleLimits";
import type { Role, RoleEdit, RolesData } from "@shared/roles/types";
import { permissionMarks, type PermissionMarks } from "./permissionMarks";

// The open «role» while a new one is being made.
export const NEW_ROLE = "new";

export interface Roles {
  roles: Signal<Role[]>;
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
  // RF-GE-13: where they were going when the unsaved changes were asked about.
  leaving: Signal<(() => void) | null>;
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

export const createRoles = ({ roles }: RolesData): Roles => {
  const all = signal(roles);
  const openId = signal(firstOpen(roles));
  const opened = computed(() => all.value.find((role) => role.id === openId.value) ?? null);
  const draft = signal(draftOf(opened.value));
  return {
    roles: all,
    marks: permissionMarks(permissionCatalog),
    listed: computed(() => [...all.value].sort(byListOrder)),
    openId,
    isPageOpen: signal(false),
    opened,
    draft,
    isDirty: computed(() => !isSameDraft(draft.value, draftOf(opened.value))),
    wasChanged: signal(false),
    nameProblem: signal(null),
    isSaving: signal(false),
    deleting: signal(null),
    leaving: signal(null),
    isAtMax: computed(() => all.value.length >= roleLimits.roles),
  };
};
