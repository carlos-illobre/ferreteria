// CU-15 CU-18 RF-CO-04 RF-GE-09 RF-GE-10 RF-GE-19: what the invoice's window shows at each step: the photo while it is read, why it was not
// read, and its review.
import type { JSX } from "preact";
import { FormBody, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { ReadingPhoto } from "@domain/ReceiptUpload/ReadingPhoto";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import type { InvoiceForm } from "../createInvoiceForm";
import { InvoiceCamera } from "./InvoiceCamera";
import type { InvoiceDraft } from "./invoiceDraft";
import { InvoiceReview } from "./InvoiceReview";
import { InvoiceStrip } from "./InvoiceStrip";
import { isTyped } from "./isTyped";

export interface InvoiceStepBodyProps {
  form: InvoiceForm;
}

// The phone's camera, or the photo it took, while it is read; the computer took it in its own window (RF-GE-19).
const Shooting = ({ form: { reading } }: InvoiceStepBodyProps): JSX.Element => {
  const photo = reading.photo.value;
  return !useViewport().isPhone.value && photo ? (
    <ReadingPhoto photo={photo} />
  ) : (
    <InvoiceCamera isTaken={reading.step.value === "reading"} onPhoto={(taken) => void reading.read(taken)} />
  );
};

const Review = ({ form, draft }: InvoiceStepBodyProps & { draft: InvoiceDraft }): JSX.Element => {
  const { step, document, photo } = form.reading;
  return (
    <InvoiceReview
      draft={draft}
      isManual={isTyped(form)}
      hasStrip={step.value !== "none" && step.value !== "read"}
      photo={document.value && photo.value}
      onChange={(changed) => (form.draft.value = changed)}
    />
  );
};

const View = ({ form }: InvoiceStepBodyProps): JSX.Element => {
  const { reading, draft, manual } = form;
  if (draft.value) return <Review form={form} draft={draft.value} />;
  const step = reading.step.value;
  if (step !== "failed" && step !== "cut") return <Shooting form={form} />;
  return <ReadProblem kind={step} isPanel onRetry={() => void reading.read()} onManual={manual} />;
};

export const InvoiceStepBody = ({ form }: InvoiceStepBodyProps): JSX.Element => (
  <FormBody>
    <Stack>
      <InvoiceStrip form={form} />
      <View form={form} />
    </Stack>
  </FormBody>
);
