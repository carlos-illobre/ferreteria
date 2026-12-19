// CU-19 RF-US-16 RF-US-25 RF-US-27: what Roles does: open a role or a new one, edit it, save it and delete it. A save
// over a role someone else changed meanwhile is not made: the role shows as it is now, with the notice.
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import type { Role, RoleSaved } from "@shared/roles/types";
import { deleteRole, saveRole } from "./api";
import { draftOf, firstOpen, NEW_ROLE, newDraft, type Roles } from "./createRoles";
import { roleNameProblem } from "./roleNameProblem";

export interface RoleActions {
  open: (id: string) => void;
  startNew: () => void;
  setName: (name: string) => void;
  setDescription: (description: string) => void;
  toggle: (id: string, isOn: boolean) => void;
  discard: () => void;
  save: () => Promise<void>;
  askDelete: () => void;
  confirmDelete: () => Promise<void>;
}

const open = (store: Roles, id: string): void => {
  store.openId.value = id;
  store.draft.value = id === NEW_ROLE ? newDraft() : draftOf(store.opened.value);
  store.wasChanged.value = false;
  store.nameProblem.value = null;
};

const putRole = (store: Roles, role: Role): void => {
  const others = store.roles.value.filter((one) => one.id !== role.id);
  store.roles.value = [...others, role];
};

// RF-US-27: the role as it is now, with the notice; one deleted meanwhile goes away, and a notice says so.
const showChanged = (store: Roles, role: Role | null): void => {
  if (!role) {
    store.roles.value = store.roles.value.filter((one) => one.id !== store.openId.value);
    open(store, firstOpen(store.roles.value));
    store.isPageOpen.value = false;
    showToast({ text: "Alguien borró este rol mientras lo editabas", icon: "circle-alert" });
    return;
  }
  putRole(store, role);
  open(store, role.id);
  store.wasChanged.value = true;
};

const afterSave = (store: Roles, answer: RoleSaved): void => {
  if (answer.isChanged) return showChanged(store, answer.role);
  putRole(store, answer.role);
  open(store, answer.role.id);
  showToast({ text: `Se guardó el rol «${answer.role.name}»`, isOk: true });
};

// Whether it answered; a failure offers «Reintentar» and what is typed stays on screen (RF-GE-02).
const attempt = async (
  store: Roles,
  call: () => Promise<RoleSaved>,
  done: (answer: RoleSaved) => void,
): Promise<boolean> => {
  store.isSaving.value = true;
  try {
    done(await call());
    return true;
  } catch {
    return false;
  } finally {
    store.isSaving.value = false;
  }
};

const withRetry = async (
  store: Roles,
  call: () => Promise<RoleSaved>,
  done: (answer: RoleSaved) => void,
): Promise<void> => {
  if (await attempt(store, call, done)) return;
  showFailure({
    text: "No se pudo guardar el rol",
    retriedText: "Se guardó el rol",
    isClosable: true,
    onRetry: () => attempt(store, call, done),
  });
};

const save = async (store: Roles): Promise<void> => {
  const draft = {
    ...store.draft.value,
    name: store.draft.value.name.trim(),
    description: store.draft.value.description.trim(),
  };
  store.nameProblem.value = roleNameProblem(draft.name, draft.id, store.roles.value);
  if (store.nameProblem.value) return;
  await withRetry(
    store,
    () => saveRole(draft),
    (answer) => afterSave(store, answer),
  );
};

const afterDelete = (store: Roles, role: Role, answer: RoleSaved): void => {
  store.deleting.value = null;
  if (answer.isChanged) return showChanged(store, answer.role);
  store.roles.value = store.roles.value.filter((one) => one.id !== role.id);
  open(store, firstOpen(store.roles.value));
  store.isPageOpen.value = false;
  showToast({ text: `Se borró el rol «${role.name}»` });
};

const confirmDelete = async (store: Roles): Promise<void> => {
  const role = store.deleting.value;
  if (!role) return;
  await withRetry(
    store,
    () => deleteRole(role),
    (answer) => afterDelete(store, role, answer),
  );
};

const edit = (store: Roles, change: Partial<Roles["draft"]["value"]>): void => {
  store.draft.value = { ...store.draft.value, ...change };
};

export const roleActions = (store: Roles): RoleActions => ({
  open: (id) => open(store, id),
  startNew: () => open(store, NEW_ROLE),
  setName: (name) => {
    store.nameProblem.value = null;
    edit(store, { name });
  },
  setDescription: (description) => edit(store, { description }),
  toggle: (id, isOn) => {
    const { mark, unmark } = store.marks;
    const marked = store.draft.value.permissions;
    edit(store, { permissions: isOn ? mark(marked, id) : unmark(marked, id) });
  },
  discard: () => open(store, store.openId.value),
  save: () => save(store),
  askDelete: () => (store.deleting.value = store.opened.value),
  confirmDelete: () => confirmDelete(store),
});
