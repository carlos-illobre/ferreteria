// CU-15 CU-18 RF-CO-04 RF-GE-07 RF-GE-08 RF-GE-09 RF-GE-10 RNF-08 (Constitución 6: the invoice is photographed and
// read, not typed)
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { FormBody, FormCheck, type FormProblem, Overlay } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { discardReading, readInvoice, type ReadInvoice } from "../api";
import { useInvoices } from "../useInvoices";
import { AddInvoiceFoot } from "./AddInvoiceFoot";
import { blankDraft, draftOf, invoiceOf, draftProblems, type InvoiceDraft } from "./invoiceDraft";
import { InvoiceCamera } from "./InvoiceCamera";
import { InvoiceReview } from "./InvoiceReview";

// review: read is what the photo said (null: typed by hand).
type Step =
  | { kind: "camera" | "reading" | "failed" }
  | { kind: "review"; draft: InvoiceDraft; read: ReadInvoice | null };

// RF-GE-08: with the month's AI cap used up, the form opens empty, to fill by hand.
const firstStep = (today: string): Step =>
  aiSpend.value === "over" ? { kind: "review", draft: blankDraft(today), read: null } : { kind: "camera" };

const TITLES = {
  camera: "Sacarle una foto a la factura",
  read: "Revisá la factura",
  manual: "Cargar la factura a mano",
};

// RF-GE-10: with no AI chosen the photo is not read: it is typed by hand looking at it.
const isTyped = (step: Step): boolean =>
  step.kind === "review" && (!step.read || aiSpend.value === "notChosen");

const titleOf = (step: Step): string => {
  if (step.kind !== "review") return TITLES.camera;
  return isTyped(step) ? TITLES.manual : TITLES.read;
};

interface BodyProps {
  step: Step;
  photo: Blob | null;
  onPhoto: (photo: Blob) => void;
  onRetry: () => void;
  onManual: () => void;
  onChange: (draft: InvoiceDraft) => void;
}

const Body = ({ step, photo, onPhoto, onRetry, onManual, onChange }: BodyProps): JSX.Element => {
  if (step.kind === "review")
    return (
      <FormBody>
        <InvoiceReview draft={step.draft} isManual={isTyped(step)} photo={photo} onChange={onChange} />
      </FormBody>
    );
  if (step.kind === "failed")
    return <ReadProblem kind="failed" isPanel onRetry={onRetry} onManual={onManual} />;
  return <InvoiceCamera isTaken={step.kind === "reading"} onPhoto={onPhoto} />;
};

// RF-GE-07: a reading left without saving is discarded, so its photo is deleted.
const discard = (read: ReadInvoice | null): void => {
  if (read?.readingId) void discardReading(read.readingId).catch(() => undefined);
};

const readOf = (step: Step): ReadInvoice | null => (step.kind === "review" ? step.read : null);

const draftIn = (step: Step): InvoiceDraft | null => (step.kind === "review" ? step.draft : null);

// RF-GE-14: while it is photographed there is nothing to say yet.
const problemsOf = (step: Step): FormProblem[] => (step.kind === "review" ? draftProblems(step.draft) : []);

interface Flow {
  step: Step;
  setStep: (step: Step) => void;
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
  const [step, setStep] = useState<Step>(() => firstStep(today));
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

// «Fotografiar una factura»: the photo, its reading and the review; saved to be paid or already paid.
// Closing it discards what was read (RF-GE-07).
export const AddInvoice = (): JSX.Element | null => {
  const invoices = useInvoices();
  const { today } = invoices.data;
  const { step, setStep, read, retry, again, photo, end } = useFlow(
    today,
    () => (invoices.isAdding.value = false),
  );
  if (!invoices.isAdding.value) return null;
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
        <Body
          step={step}
          photo={readOf(step) && photo}
          onPhoto={read}
          onRetry={retry}
          onManual={() => setStep({ kind: "review", draft: blankDraft(today), read: null })}
          onChange={(draft) => step.kind === "review" && setStep({ ...step, draft })}
        />
      </Overlay>
    </FormCheck>
  );
};
