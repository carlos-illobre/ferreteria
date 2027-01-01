// RF-GE-10 ADR-0034 §1: deleting the photos for the AI test asks first: they do not come back.
import type { JSX } from "preact";
import { ConfirmDialog } from "@modules/ui-kit/client/ui/index";

export interface DeleteExamplesDialogProps {
  onClose: () => void;
  onDelete: () => void;
}

export const DeleteExamplesDialog = ({ onClose, onDelete }: DeleteExamplesDialogProps): JSX.Element => (
  <ConfirmDialog
    title="¿Borrar las fotos de ejemplo?"
    icon="trash-2"
    confirmLabel="Borrar las fotos"
    onClose={onClose}
    onConfirm={onDelete}
  >
    Se borran todas, con lo que se cargó en cada una, y no se pueden recuperar. Las ventas, los remitos, las
    facturas y los pagos que se cargaron con ellas quedan como están.
  </ConfirmDialog>
);
