// CU-15 CU-18 RF-CO-04 RF-GE-09 RF-GE-10 RF-GE-19: what the invoice's window shows at each step: the photo, why it was not
// read, and its review.
import type { JSX } from "preact";
import { FormBody, useViewport } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadingPhoto } from "@domain/ReceiptUpload/ReadingPhoto";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import type { ReadInvoice } from "../api";
import { InvoiceCamera } from "./InvoiceCamera";
import type { InvoiceDraft } from "./invoiceDraft";
import { InvoiceReview } from "./InvoiceReview";
import { takenHint } from "./takenHint";

// review: read is what the photo said (null: typed by hand).
export type InvoiceStep =
  | { kind: "camera" | "reading" | "failed" }
  | { kind: "review"; draft: InvoiceDraft; read: ReadInvoice | null };

// RF-GE-10: with no AI chosen the photo is not read: it is typed by hand looking at it.
export const isTyped = (step: InvoiceStep): boolean =>
  step.kind === "review" && (!step.read || aiSpend.value === "notChosen");

export interface InvoiceStepBodyProps {
  step: InvoiceStep;
  // The one being read, or read.
  photo: Blob | null;
  onPhoto: (photo: Blob) => void;
  onRetry: () => void;
  onManual: () => void;
  onChange: (draft: InvoiceDraft) => void;
}

// The phone's camera, or the photo it took, while it is read; the computer took it in its own window (RF-GE-19).
const Shooting = ({
  step,
  photo,
  onPhoto,
}: Pick<InvoiceStepBodyProps, "step" | "photo" | "onPhoto">): JSX.Element =>
  !useViewport().isPhone.value && photo ? (
    <ReadingPhoto photo={photo} caption={takenHint()} />
  ) : (
    <InvoiceCamera isTaken={step.kind === "reading"} onPhoto={onPhoto} />
  );

export const InvoiceStepBody = ({
  step,
  photo,
  onPhoto,
  onRetry,
  onManual,
  onChange,
}: InvoiceStepBodyProps): JSX.Element => {
  if (step.kind === "review")
    return (
      <FormBody>
        <InvoiceReview
          draft={step.draft}
          isManual={isTyped(step)}
          photo={step.read && photo}
          onChange={onChange}
        />
      </FormBody>
    );
  if (step.kind === "failed")
    return <ReadProblem kind="failed" isPanel onRetry={onRetry} onManual={onManual} />;
  return <Shooting step={step} photo={photo} onPhoto={onPhoto} />;
};
