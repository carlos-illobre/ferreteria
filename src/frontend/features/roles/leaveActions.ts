// RF-GE-13: going to another role, to a new one or back to the list; with unsaved changes, only after asking (the
// screen declares them, useUnsaved).
import { leaveGuard } from "@lib/router/leaveGuard";
import { draftOf, NEW_ROLE, newDraft, type Roles } from "./createRoles";

export interface LeaveActions {
  // Another role of the list; the one that is open stays as it is.
  choose: (id: string) => void;
  startNew: () => void;
  // The phone's page, back to the list.
  closePage: () => void;
}

export const openRole = (store: Roles, id: string): void => {
  store.openId.value = id;
  store.draft.value = id === NEW_ROLE ? newDraft() : draftOf(store.opened.value);
  store.wasChanged.value = false;
  store.nameProblem.value = null;
};

export const leaveActions = (store: Roles): LeaveActions => ({
  choose: (id) => {
    if (id !== store.openId.value) leaveGuard.leave(() => openRole(store, id));
  },
  startNew: () => leaveGuard.leave(() => openRole(store, NEW_ROLE)),
  closePage: () =>
    leaveGuard.leave(() => {
      openRole(store, store.openId.value);
      store.isPageOpen.value = false;
    }),
});
