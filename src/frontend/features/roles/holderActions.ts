// CU-19 RF-US-36 RF-US-18 RF-US-24 RF-US-27 RF-US-29: giving the open role to someone or taking it away, as in
// Administración: it shows at once and is saved by the same routes; the answer is the person's roles as they are now,
// also what someone else changed meanwhile. Not confirming who acts puts it back.
import { HttpError } from "@lib/http/HttpError";
import { canDo } from "@domain/Access/canDo";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";
import { getRolesData, giveRole, takeRole } from "./api";
import { firstOpen, type Roles } from "./createRoles";
import { keptOpening } from "./keptOpening";
import { openRole } from "./leaveActions";
import { lostPermissions } from "./lostPermissions";
import { withHolders } from "./withHolders";

export interface HolderActions {
  give: (user: AuthorizedUser) => void;
  confirmTake: () => void;
}

interface Change {
  user: AuthorizedUser;
  role: Role;
  isGiven: boolean;
}

const showRoles = (store: Roles, email: string, next: (roles: string[]) => string[]): void => {
  const users = store.users.value;
  if (!users) return;
  const shown = users.map((one) => (one.email === email ? { ...one, roles: next(one.roles ?? []) } : one));
  store.users.value = shown;
  store.roles.value = withHolders(store.roles.value, shown);
};

const showChange = (store: Roles, { user, role }: Change, isHeld: boolean): void =>
  showRoles(store, user.email, (roles) => [
    ...roles.filter((id) => id !== role.id),
    ...(isHeld ? [role.id] : []),
  ]);

// Someone else took the access or the role away, or changed what one or the other may have: trying again would fail too.
const changedCodes = new Set<string | null>([
  "user_not_found",
  "role_not_found",
  "too_many_user_roles",
  "no_permission",
  "not_own_permission",
]);

// The open role as it is now, or the first one if it is gone.
const reopen = (store: Roles): void => {
  if (store.opened.value) return openRole(store, store.openId.value);
  store.isPageOpen.value = false;
  openRole(store, firstOpen(store.roles.value));
};

// RF-US-27: everything as it is now. What was begun to edit since stays: saving it says whether the role changed.
const showAsItIsNow = async (store: Roles): Promise<void> => {
  keptOpening.keep(null);
  const { roles, users } = await getRolesData();
  const isEditing = store.isDirty.value;
  store.users.value = users ?? null;
  if (!isEditing) {
    store.roles.value = roles;
    reopen(store);
  }
  showToast({
    text: "No se hizo: alguien cambió algo mientras tanto. Mirá cómo quedó.",
    icon: "circle-alert",
  });
};

const doneText = ({ user, role, isGiven }: Change): string => {
  if (user.isYou) return isGiven ? `Te diste el rol «${role.name}»` : `Te quitaste el rol «${role.name}»`;
  return isGiven ? `Se le dio «${role.name}» a ${user.email}` : `Se le quitó «${role.name}» a ${user.email}`;
};

// RF-US-24: whether what one may do changes, which opens the screen again: with this role open.
const keepOpen = (store: Roles, { user, role, isGiven }: Change): void => {
  if (!user.isYou) return;
  const isChanging = isGiven
    ? role.permissions.some((id) => !canDo(id))
    : lostPermissions(store, user, role).length > 0;
  if (isChanging) keptOpening.keep({ id: role.id, isPageOpen: store.isPageOpen.value });
};

const send = async (store: Roles, { user, role, isGiven }: Change, key: string): Promise<void> => {
  const { roles } = await (isGiven ? giveRole : takeRole)({ email: user.email, roleId: role.id }, key);
  showRoles(store, user.email, () => roles);
};

const isChangedMeanwhile = (error: unknown): boolean =>
  error instanceof HttpError && changedCodes.has(error.code);

const save = (store: Roles, change: Change): void => {
  keepOpen(store, change);
  showChange(store, change, change.isGiven);
  // «Reintentar» says by itself whether it saved.
  let isRetry = false;
  const attempt = async (key: string): Promise<void> => {
    const isFirst = !isRetry;
    isRetry = true;
    try {
      await send(store, change, key);
      if (isFirst) showToast({ text: doneText(change), isOk: true });
    } catch (error) {
      if (!isChangedMeanwhile(error)) throw error;
      await showAsItIsNow(store);
      if (!isFirst) throw error;
    }
  };
  void saveOrRetry(attempt, {
    text: "No se pudieron guardar los roles",
    retriedText: "Se guardaron los roles",
    isClosable: true,
    revert: () => {
      keptOpening.keep(null);
      showChange(store, change, !change.isGiven);
    },
  });
};

export const holderActions = (store: Roles): HolderActions => ({
  give: (user) => {
    const role = store.opened.value;
    store.isGiving.value = false;
    if (role) save(store, { user, role, isGiven: true });
  },
  confirmTake: () => {
    const [role, user] = [store.opened.value, store.taking.value];
    store.taking.value = null;
    if (role && user) save(store, { user, role, isGiven: false });
  },
});
