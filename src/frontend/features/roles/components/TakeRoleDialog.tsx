// CU-19 RF-US-36 RF-US-29: taking the open role away asks first, with what the person loses.
import type { JSX } from "preact";
import { ConfirmDialog } from "@modules/ui-kit/client/ui/index";
import { confirmNoteOf } from "@domain/RoleGiving/confirmNoteOf";
import { lossText } from "../lossText";
import { lostPermissions } from "../lostPermissions";
import { useRoles } from "../useRoles";

export const TakeRoleDialog = (): JSX.Element | null => {
  const store = useRoles();
  const [role, user] = [store.opened.value, store.taking.value];
  if (!role || !user) return null;
  const isYou = Boolean(user.isYou);
  return (
    <ConfirmDialog
      title={isYou ? "¿Quitarte el rol?" : "¿Quitarle el rol?"}
      icon="user-minus"
      confirmLabel="Quitar el rol"
      onClose={() => (store.taking.value = null)}
      onConfirm={store.confirmTake}
    >
      <b>{user.email}</b> deja de tener el rol <b>{role.name}</b>.{" "}
      {lossText(lostPermissions(store, user, role), isYou)} {confirmNoteOf(user, [{ role, isGiven: false }])}
    </ConfirmDialog>
  );
};
