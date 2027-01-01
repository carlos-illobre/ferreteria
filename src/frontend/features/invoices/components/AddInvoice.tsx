// CU-15 CU-18 RF-CO-04 RF-GE-07 RF-GE-08 RF-GE-09 RF-GE-10 RF-GE-19 RNF-08 (Constitución 6: the invoice is photographed and
// read, not typed)
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { FormCheck, Overlay, useViewport } from "@modules/ui-kit/client/ui/index";
import { LazyDocumentPhoto } from "@domain/PhotoWindow/LazyDocumentPhoto";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { createInvoiceForm, type InvoiceForm } from "../createInvoiceForm";
import { useInvoices } from "../useInvoices";
import { AddInvoiceFoot } from "./AddInvoiceFoot";
import { draftProblems, invoiceOf, type InvoiceDraft } from "./invoiceDraft";
import { InvoiceStepBody } from "./InvoiceStepBody";
import { isTyped } from "./isTyped";

const titleOf = (form: InvoiceForm): string => {
  if (!form.draft.value) return "Sacarle una foto a la factura";
  return isTyped(form) ? "Cargar la factura a mano" : "Revisá la factura";
};

const InvoiceSteps = ({ form, onClose }: { form: InvoiceForm; onClose: () => void }): JSX.Element => {
  const invoices = useInvoices();
  const draft = form.draft.value;
  const close = (): void => {
    onClose();
    form.end();
  };
  const save = (given: InvoiceDraft): void => {
    const invoice = invoiceOf(given, form.reading.document.value, invoices.data.today);
    onClose();
    form.end(true);
    invoices.add(invoice);
  };
  return (
    // RF-GE-14: while it is photographed there is nothing to say yet.
    <FormCheck problems={draft ? draftProblems(draft) : []}>
      <Overlay
        title={titleOf(form)}
        icon={draft && isTyped(form) ? "pencil" : "camera"}
        foot={
          <AddInvoiceFoot
            draft={draft}
            hasPhoto={form.reading.photo.value !== null}
            onAgain={form.again}
            onSave={save}
            onClose={close}
          />
        }
        onClose={close}
      >
        <InvoiceStepBody form={form} />
      </Overlay>
    </FormCheck>
  );
};

// «Fotografiar una factura»: the photo, its reading and the review; saved to be paid or already paid.
// Closing it discards what was read (RF-GE-07).
export const AddInvoice = (): JSX.Element | null => {
  const invoices = useInvoices();
  const [form] = useState(() => createInvoiceForm(invoices.data.today));
  const isPhone = useViewport().isPhone.value;
  if (!invoices.isAdding.value) return null;
  const close = (): void => {
    invoices.isAdding.value = false;
  };
  const isCamera = !form.draft.value && form.reading.step.value === "none";
  if (!isCamera || isPhone) return <InvoiceSteps form={form} onClose={close} />;
  return (
    <LazyDocumentPhoto
      kind="invoice"
      note={<SpendNear />}
      onPhoto={(photo) => void form.reading.read(photo)}
      onClose={close}
    />
  );
};
