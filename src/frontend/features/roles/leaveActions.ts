// RF-GE-13: going to another role, to a new one or back to the list; with unsaved changes, only after asking.
import { draftOf, NEW_ROLE, newDraft, type Roles } from "./createRoles";

export interface LeaveActions {
  // Another role of the list; the one that is open stays as it is.
  choose: (id: string) => void;
  startNew: () => void;
  // The phone's page, back to the list.
  closePage: () => void;
  stay: () => void;
  confirmLeave: () => void;
}

export const openRole = (store: Roles, id: string): void => {
  store.openId.value = id;
  store.draft.value = id === NEW_ROLE ? newDraft() : draftOf(store.opened.value);
  store.wasChanged.value = false;
  store.nameProblem.value = null;
};

const leave = (store: Roles, go: () => void): void => {
  if (store.isDirty.value) store.leaving.value = go;
  else go();
};

export const leaveActions = (store: Roles): LeaveActions => ({
  choose: (id) => {
    if (id !== store.openId.value) leave(store, () => openRole(store, id));
  },
  startNew: () => leave(store, () => openRole(store, NEW_ROLE)),
  closePage: () =>
    leave(store, () => {
      openRole(store, store.openId.value);
      store.isPageOpen.value = false;
    }),
  stay: () => (store.leaving.value = null),
  confirmLeave: () => {
    const go = store.leaving.value;
    store.leaving.value = null;
    go?.();
  },
});
