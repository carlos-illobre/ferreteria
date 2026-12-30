// CU-15 RF-CO-04 RF-GE-08 RF-GE-14: the foot of «Fotografiar una factura»: while it is reviewed, another photo and «Guardar», which says what is
// missing; before, only «Cancelar».
import type { JSX } from "preact";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { Button, FormButton, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { InvoiceDraft } from "./invoiceDraft";

export interface AddInvoiceFootProps {
  // Null until it is reviewed.
  draft: InvoiceDraft | null;
  hasPhoto: boolean;
  onAgain: () => void;
  onSave: (draft: InvoiceDraft) => void;
  onClose: () => void;
}

export const AddInvoiceFoot = (props: AddInvoiceFootProps): JSX.Element => {
  const { draft, hasPhoto, onAgain, onSave, onClose } = props;
  if (!draft)
    return (
      <OverlayFoot>
        <Button variant="plain" onClick={onClose}>
          Cancelar
        </Button>
      </OverlayFoot>
    );
  const again = aiSpend.value !== "over" && (
    <Button variant="plain" icon="camera" onClick={onAgain}>
      {hasPhoto ? "Sacarla de nuevo" : "Sacarle una foto"}
    </Button>
  );
  return (
    <OverlayFoot start={again || undefined}>
      <FormButton onSave={() => onSave(draft)}>Guardar</FormButton>
    </OverlayFoot>
  );
};
