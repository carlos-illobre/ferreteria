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

// Taken first: at the limit of roles per person, taking one makes room for another (RF-US-26).
const changeEach = async (email: string, taken: string[], given: string[]): Promise<void> => {
  for (const roleId of taken) await takeRole(email, roleId);
  for (const roleId of given) await giveRole(email, roleId);
};

const saveUserRoles = (store: Admin, email: string, roles: string[]): void => {
  const user = store.users.value.find((one) => one.email === email);
  if (!user) return;
  const had = user.roles ?? [];
  const taken = had.filter((id) => !roles.includes(id));
  const given = roles.filter((id) => !had.includes(id));
  store.users.value = store.users.value.map((one) => (one === user ? { ...one, roles } : one));
  void saveOrRetry(() => changeEach(email, taken, given), texts);
  showToast({
    text: user.isYou ? "Se guardaron tus roles" : `Se guardaron los roles de ${email}`,
    isOk: true,
  });
};

export const userRoleActions = (store: Admin): UserRoleActions => ({
  saveUserRoles: (email, roles) => saveUserRoles(store, email, roles),
});
