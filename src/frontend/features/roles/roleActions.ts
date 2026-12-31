// CU-19 RF-US-16 RF-US-25 RF-US-27: what Roles does: open a role or a new one, edit it, save it and delete it. A save
// over a role someone else changed meanwhile is not made: the role shows as it is now, with the notice.
import { withoutNameMarks } from "@modules/access/shared/roleSchemas";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { Role, RoleSaved } from "@shared/roles/types";
import { deleteRole, saveRole } from "./api";
import { firstOpen, type Roles } from "./createRoles";
import { holderActions, type HolderActions } from "./holderActions";
import { leaveActions, openRole, type LeaveActions } from "./leaveActions";
import { roleNameProblem } from "./roleNameProblem";

export interface RoleActions extends LeaveActions, HolderActions {
  open: (id: string) => void;
  setName: (name: string) => void;
  setDescription: (description: string) => void;
  toggle: (id: string, isOn: boolean) => void;
  discard: () => void;
  save: () => Promise<void>;
  askDelete: () => void;
  confirmDelete: () => Promise<void>;
}

const putRole = (store: Roles, role: Role): void => {
  const others = store.roles.value.filter((one) => one.id !== role.id);
  store.roles.value = [...others, role];
};

// RF-US-27: the role as it is now, with the notice; one deleted meanwhile goes away, and a notice says so.
const showChanged = (store: Roles, role: Role | null): void => {
  if (!role) {
    store.roles.value = store.roles.value.filter((one) => one.id !== store.openId.value);
    openRole(store, firstOpen(store.roles.value));
    store.isPageOpen.value = false;
    showToast({ text: "Alguien borró este rol mientras lo editabas", icon: "circle-alert" });
    return;
  }
  putRole(store, role);
  openRole(store, role.id);
  store.wasChanged.value = true;
};

const afterSave = (store: Roles, answer: RoleSaved): void => {
  if (answer.isChanged) return showChanged(store, answer.role);
  putRole(store, answer.role);
  openRole(store, answer.role.id);
  showToast({ text: `Se guardó el rol «${answer.role.name}»`, isOk: true });
};

const attempt = async (
  store: Roles,
  call: () => Promise<RoleSaved>,
  done: (answer: RoleSaved) => void,
): Promise<void> => {
  store.isSaving.value = true;
  try {
    done(await call());
  } finally {
    store.isSaving.value = false;
  }
};

// A failure offers «Reintentar» and what is typed stays on screen (RF-GE-02); not confirming who acts (changing
// the Administrador, RF-US-29) only leaves it there.
const withRetry = (
  store: Roles,
  call: (key: string) => Promise<RoleSaved>,
  done: (answer: RoleSaved) => void,
): Promise<void> =>
  saveOrRetry((key) => attempt(store, () => call(key), done), {
    text: "No se pudo guardar el rol",
    retriedText: "Se guardó el rol",
    isClosable: true,
  });

const save = async (store: Roles): Promise<void> => {
  const draft = {
    ...store.draft.value,
    // S4 UI-3: the server refuses a name with marks that turn its direction or do not show; they never go.
    name: withoutNameMarks(store.draft.value.name).trim(),
    description: store.draft.value.description.trim(),
  };
  store.nameProblem.value = roleNameProblem(draft.name, draft.id, store.roles.value);
  if (store.nameProblem.value) return;
  await withRetry(
    store,
    (key) => saveRole(draft, key),
    (answer) => afterSave(store, answer),
  );
};

const afterDelete = (store: Roles, role: Role, answer: RoleSaved): void => {
  store.deleting.value = null;
  if (answer.isChanged) return showChanged(store, answer.role);
  store.roles.value = store.roles.value.filter((one) => one.id !== role.id);
  openRole(store, firstOpen(store.roles.value));
  store.isPageOpen.value = false;
  showToast({ text: `Se borró el rol «${role.name}»` });
};

const confirmDelete = async (store: Roles): Promise<void> => {
  const role = store.deleting.value;
  if (!role) return;
  const users = store.users.value?.filter(({ roles }) => roles?.includes(role.id));
  const holders = users ? users.map(({ email }) => email) : null;
  await withRetry(
    store,
    (key) => deleteRole({ role, holders }, key),
    (answer) => afterDelete(store, role, answer),
  );
};

const edit = (store: Roles, change: Partial<Roles["draft"]["value"]>): void => {
  store.draft.value = { ...store.draft.value, ...change };
};

export const roleActions = (store: Roles): RoleActions => ({
  open: (id) => openRole(store, id),
  ...leaveActions(store),
  ...holderActions(store),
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
  discard: () => openRole(store, store.openId.value),
  save: () => save(store),
  askDelete: () => (store.deleting.value = store.opened.value),
  confirmDelete: () => confirmDelete(store),
});
