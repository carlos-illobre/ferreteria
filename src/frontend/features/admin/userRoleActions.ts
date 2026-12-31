// CU-19 RF-US-18 RF-US-24 RF-US-27: the roles of a person change on screen at once and are saved one by one, each
// role given or taken on its own, so two people changing them at once never undo each other; «Se guardaron» shows
// once they all are. What fails to save stays on screen with «Reintentar», which saves them again (giving or taking
// twice changes nothing).
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { saveRoleSteps } from "./api";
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
const changeEach = (change: Change): Promise<void> =>
  saveRoleSteps(
    change.email,
    [
      ...change.taken.map((roleId) => ({ roleId, isGiven: false })),
      ...change.given.map((roleId) => ({ roleId, isGiven: true })),
    ],
    (roleId) => {
      const kept = change.saved.filter((id) => id !== roleId);
      change.saved = change.given.includes(roleId) ? [...kept, roleId] : kept;
    },
  );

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
  const saved = user.isYou ? "Se guardaron tus roles" : `Se guardaron los roles de ${email}`;
  // RF-US-29: giving or taking a fixed role asks to confirm who acts; not confirmed, the screen shows what was
  // saved before it. «Reintentar» says it saved by itself.
  let isRetry = false;
  const save = async (): Promise<void> => {
    const isFirst = !isRetry;
    isRetry = true;
    await changeEach(change);
    store.roleSaves.value += 1;
    if (isFirst) showToast({ text: saved, isOk: true });
  };
  void saveOrRetry(save, { ...texts, revert: () => showRoles(store, email, change.saved) });
};

export const userRoleActions = (store: Admin): UserRoleActions => ({
  saveUserRoles: (email, roles) => saveUserRoles(store, email, roles),
});
