// CU-15 CU-18 RF-CO-04 RF-GE-07 RF-GE-08 RF-GE-09 RNF-08 (Constitución 6: the invoice is photographed and
// read, not typed)
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { Button, Overlay, OverlayFoot } from "@lib/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { readInvoice } from "../api";
import { useInvoices } from "../useInvoices";
import { blankDraft, draftOf, isDraftReady, readOf, type InvoiceDraft } from "./invoiceDraft";
import { InvoiceCamera } from "./InvoiceCamera";
import { InvoiceReview } from "./InvoiceReview";

type Step =
  { kind: "camera" | "reading" | "failed" } | { kind: "review"; draft: InvoiceDraft; isManual: boolean };

// RF-GE-08: with the month's AI cap used up, the form opens empty, to fill by hand.
const firstStep = (today: string): Step =>
  aiSpend.value === "over"
    ? { kind: "review", draft: blankDraft(today), isManual: true }
    : { kind: "camera" };

const TITLES = {
  camera: "Sacarle una foto a la factura",
  read: "Revisá la factura",
  manual: "Cargar la factura a mano",
};

const titleOf = (step: Step): string => {
  if (step.kind !== "review") return TITLES.camera;
  return step.isManual ? TITLES.manual : TITLES.read;
};

interface FootProps {
  step: Step;
  onAgain: () => void;
  onSave: (draft: InvoiceDraft) => void;
  onClose: () => void;
}

const Foot = ({ step, onAgain, onSave, onClose }: FootProps): JSX.Element => {
  if (step.kind !== "review")
    return (
      <OverlayFoot>
        <Button variant="plain" onClick={onClose}>
          Cancelar
        </Button>
      </OverlayFoot>
    );
  const again = aiSpend.value !== "over" && (
    <Button variant="plain" icon="camera" onClick={onAgain}>
      {step.isManual ? "Sacarle una foto" : "Sacarla de nuevo"}
    </Button>
  );
  return (
    <OverlayFoot start={again || undefined}>
      <Button variant="soft" isDisabled={!isDraftReady(step.draft)} onClick={() => onSave(step.draft)}>
        Guardar
      </Button>
    </OverlayFoot>
  );
};

interface BodyProps {
  step: Step;
  onShoot: () => void;
  onManual: () => void;
  onChange: (draft: InvoiceDraft, isManual: boolean) => void;
}

const Body = ({ step, onShoot, onManual, onChange }: BodyProps): JSX.Element => {
  if (step.kind === "review")
    return (
      <InvoiceReview
        draft={step.draft}
        isManual={step.isManual}
        onChange={(draft) => onChange(draft, step.isManual)}
      />
    );
  if (step.kind === "failed")
    return <ReadProblem kind="failed" isPanel onRetry={onShoot} onManual={onManual} />;
  return <InvoiceCamera isTaken={step.kind === "reading"} onShoot={onShoot} />;
};

// «Fotografiar una factura»: the photo, its reading and the review; saved to be paid or already paid.
// Closing it discards what was read (RF-GE-07).
export const AddInvoice = (): JSX.Element | null => {
  const invoices = useInvoices();
  const { today } = invoices.data;
  const [step, setStep] = useState<Step>(() => firstStep(today));
  // Closed while reading: the reading that comes back late is dropped.
  const visit = useRef(0);
  if (!invoices.isAdding.value) return null;
  const close = (): void => {
    invoices.isAdding.value = false;
    visit.current += 1;
    setStep(firstStep(today));
  };
  const shoot = (): void => {
    const shot = visit.current;
    const isCurrent = (): boolean => shot === visit.current;
    setStep({ kind: "reading" });
    readInvoice().then(
      (read) => isCurrent() && setStep({ kind: "review", draft: draftOf(read, today), isManual: false }),
      () => isCurrent() && setStep({ kind: "failed" }),
    );
  };
  const save = (draft: InvoiceDraft): void => {
    close();
    invoices.add(readOf(draft), draft.isPaid ? draft.paidDate : null);
  };
  return (
    <Overlay
      title={titleOf(step)}
      icon={step.kind === "review" && step.isManual ? "pencil" : "camera"}
      foot={<Foot step={step} onAgain={() => setStep({ kind: "camera" })} onSave={save} onClose={close} />}
      onClose={close}
    >
      <Body
        step={step}
        onShoot={shoot}
        onManual={() => setStep({ kind: "review", draft: blankDraft(today), isManual: true })}
        onChange={(draft, isManual) => setStep({ kind: "review", draft, isManual })}
      />
    </Overlay>
  );
};
