// CU-15 CU-18 RF-CO-04 RF-GE-07 RF-GE-08 RF-GE-09 RF-GE-10 RF-GE-19 RNF-08 (Constitución 6: the invoice is photographed and
// read, not typed)
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { FormCheck, type FormProblem, Overlay, useViewport } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { LazyDocumentPhoto } from "@domain/PhotoWindow/LazyDocumentPhoto";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { discardReading, readInvoice, type ReadInvoice } from "../api";
import { useInvoices } from "../useInvoices";
import { AddInvoiceFoot } from "./AddInvoiceFoot";
import { blankDraft, draftOf, invoiceOf, draftProblems, type InvoiceDraft } from "./invoiceDraft";
import { InvoiceStepBody, isTyped, type InvoiceStep } from "./InvoiceStepBody";

// RF-GE-08: with the month's AI cap used up, the form opens empty, to fill by hand.
const firstStep = (today: string): InvoiceStep =>
  aiSpend.value === "over" ? { kind: "review", draft: blankDraft(today), read: null } : { kind: "camera" };

const TITLES = {
  camera: "Sacarle una foto a la factura",
  read: "Revisá la factura",
  manual: "Cargar la factura a mano",
};

const titleOf = (step: InvoiceStep): string => {
  if (step.kind !== "review") return TITLES.camera;
  return isTyped(step) ? TITLES.manual : TITLES.read;
};

// RF-GE-07: a reading left without saving is discarded, so its photo is deleted.
const discard = (read: ReadInvoice | null): void => {
  if (read?.readingId) void discardReading(read.readingId).catch(() => undefined);
};

const readOf = (step: InvoiceStep): ReadInvoice | null => (step.kind === "review" ? step.read : null);

const draftIn = (step: InvoiceStep): InvoiceDraft | null => (step.kind === "review" ? step.draft : null);

// RF-GE-14: while it is photographed there is nothing to say yet.
const problemsOf = (step: InvoiceStep): FormProblem[] =>
  step.kind === "review" ? draftProblems(step.draft) : [];

interface Flow {
  step: InvoiceStep;
  setStep: (step: InvoiceStep) => void;
  // Reads a photo; the last one again for «Reintentar».
  read: (photo: Blob) => void;
  retry: () => void;
  // Another photo in place of what was read.
  again: () => void;
  // The last photo taken.
  photo: Blob | null;
  // Closes the window: what was read and not saved is discarded unless `isSaved`.
  end: (isSaved?: boolean) => void;
}

// The window's steps. Closed while reading, the reading that comes back late is discarded.
const useFlow = (today: string, onClose: () => void): Flow => {
  const [step, setStep] = useState<InvoiceStep>(() => firstStep(today));
  const visit = useRef(0);
  const photo = useRef<Blob | null>(null);
  const read = (shot: Blob): void => {
    const current = visit.current;
    photo.current = shot;
    setStep({ kind: "reading" });
    readInvoice(shot).then(
      (done) =>
        current === visit.current
          ? setStep({ kind: "review", draft: draftOf(done, today), read: done })
          : discard(done),
      () => current === visit.current && setStep({ kind: "failed" }),
    );
  };
  const end = (isSaved = false): void => {
    if (!isSaved) discard(readOf(step));
    onClose();
    visit.current += 1;
    setStep(firstStep(today));
  };
  return {
    step,
    setStep,
    read,
    again: () => {
      discard(readOf(step));
      setStep({ kind: "camera" });
    },
    retry: () => photo.current && read(photo.current),
    photo: photo.current,
    end,
  };
};

const InvoiceSteps = ({ flow }: { flow: Flow }): JSX.Element => {
  const invoices = useInvoices();
  const { today } = invoices.data;
  const { step, setStep, read, retry, again, photo, end } = flow;
  const save = (draft: InvoiceDraft): void => {
    end(true);
    invoices.add(invoiceOf(draft, readOf(step), today));
  };
  return (
    <FormCheck problems={problemsOf(step)}>
      <Overlay
        title={titleOf(step)}
        icon={isTyped(step) ? "pencil" : "camera"}
        foot={
          <AddInvoiceFoot
            draft={draftIn(step)}
            hasPhoto={readOf(step) !== null}
            onAgain={again}
            onSave={save}
            onClose={() => end()}
          />
        }
        onClose={() => end()}
      >
        <InvoiceStepBody
          step={step}
          photo={photo}
          onPhoto={read}
          onRetry={retry}
          onManual={() => setStep({ kind: "review", draft: blankDraft(today), read: null })}
          onChange={(draft) => step.kind === "review" && setStep({ ...step, draft })}
        />
      </Overlay>
    </FormCheck>
  );
};

// «Fotografiar una factura»: the photo, its reading and the review; saved to be paid or already paid.
// Closing it discards what was read (RF-GE-07).
export const AddInvoice = (): JSX.Element | null => {
  const invoices = useInvoices();
  const { today } = invoices.data;
  const flow = useFlow(today, () => (invoices.isAdding.value = false));
  const isPhone = useViewport().isPhone.value;
  if (!invoices.isAdding.value) return null;
  const { step, read, end } = flow;
  if (step.kind !== "camera" || isPhone) return <InvoiceSteps flow={flow} />;
  return <LazyDocumentPhoto kind="invoice" note={<SpendNear />} onPhoto={read} onClose={() => end()} />;
};
