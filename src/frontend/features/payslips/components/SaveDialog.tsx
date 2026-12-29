// CU-26: a window with a form, which closes and saves; what keeps it from being saved, it says (RF-GE-14).
import type { JSX } from "preact";
import { FormDialog, type FormDialogProps } from "@modules/ui-kit/client/ui/index";

export const SaveDialog = ({ onSave, onClose, ...props }: FormDialogProps): JSX.Element => (
  <FormDialog
    {...props}
    onClose={onClose}
    onSave={() => {
      onClose();
      onSave();
    }}
  />
);
