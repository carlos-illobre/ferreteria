// CU-01 RF-US-01 RF-US-35: taking someone's access away asks first.
import type { JSX } from "preact";
import { ConfirmDialog } from "@modules/ui-kit/client/ui/index";

export interface RemoveUserDialogProps {
  email: string;
  onClose: () => void;
  onRemove: () => void;
}

export const RemoveUserDialog = ({ email, onClose, onRemove }: RemoveUserDialogProps): JSX.Element => (
  <ConfirmDialog
    title="¿Quitar el acceso?"
    icon="user-minus"
    confirmLabel="Quitar el acceso"
    onClose={onClose}
    onConfirm={onRemove}
  >
    <b>{email}</b> ya no va a poder entrar y se le cierra lo que tenga abierto; lo que hizo queda guardado.
  </ConfirmDialog>
);
