// RF-GE-13: the question before what was not saved is lost.
import type { JSX } from "preact";
import { ConfirmDialog } from "@modules/ui-kit/client/ui/index";

export interface DiscardDialogProps {
  onClose: () => void;
  onDiscard: () => void;
}

export const DiscardDialog = ({ onClose, onDiscard }: DiscardDialogProps): JSX.Element => (
  <ConfirmDialog
    title="¿Descartar los cambios?"
    icon="rotate-ccw"
    confirmLabel="Descartar"
    onClose={onClose}
    onConfirm={onDiscard}
  >
    Se pierde lo que no guardaste.
  </ConfirmDialog>
);
