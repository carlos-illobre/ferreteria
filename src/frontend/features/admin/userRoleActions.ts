// CU-19 RF-US-18 RF-US-24 RF-US-27: the roles of a person change on screen at once and are saved one by one, each
// role given or taken on its own, so two people changing them at once never undo each other. What fails to save
// stays on screen with «Reintentar», which saves them again (giving or taking twice changes nothing).
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import { showToast } from "@lib/ui/Toast/showToast";
import { giveRole, takeRole } from "./api";
import type { Admin } from "./createAdmin";

export interface UserRoleActions {
  // The roles the person keeps.
  saveUserRoles: (email: string, roles: string[]) => void;
}

const texts = { text: "No se pudieron guardar los roles", retriedText: "Se guardaron los roles" };

interface Change {
  email: string;
  taken: string[];
  given: string[];
  // The roles saved so far, step by step.
  saved: string[];
}

// Taken first: at the limit of roles per person, taking one makes room for another (RF-US-26).
const changeEach = async (change: Change): Promise<void> => {
  for (const roleId of change.taken) {
    await takeRole(change.email, roleId);
    change.saved = change.saved.filter((id) => id !== roleId);
  }
  for (const roleId of change.given) {
    await giveRole(change.email, roleId);
    change.saved = [...change.saved, roleId];
  }
};

const showRoles = (store: Admin, email: string, roles: string[]): void => {
  store.users.value = store.users.value.map((one) => (one.email === email ? { ...one, roles } : one));
};

const saveUserRoles = (store: Admin, email: string, roles: string[]): void => {
  const user = store.users.value.find((one) => one.email === email);
  if (!user) return;
  const had = user.roles ?? [];
  const taken = had.filter((id) => !roles.includes(id));
  const given = roles.filter((id) => !had.includes(id));
  const change = { email, taken, given, saved: had };
  showRoles(store, email, roles);
  const hide = showToast({
    text: user.isYou ? "Se guardaron tus roles" : `Se guardaron los roles de ${email}`,
    isOk: true,
  });
  // RF-US-29: giving or taking a fixed role asks to confirm who acts; not confirmed, the screen shows what was
  // saved before it.
  void saveOrRetry(() => changeEach(change), {
    ...texts,
    revert: () => {
      hide();
      showRoles(store, email, change.saved);
    },
  });
};

export const userRoleActions = (store: Admin): UserRoleActions => ({
  saveUserRoles: (email, roles) => saveUserRoles(store, email, roles),
});
