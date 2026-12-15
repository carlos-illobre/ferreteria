// CU-15 RF-CO-04 RNF-08 (Constitución 6: the invoice is photographed and read, not typed)
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { Button, Icon, Overlay } from "@lib/ui/index";
import { readInvoice } from "../api";
import { useInvoices } from "../useInvoices";
import { draftOf, readOf, type InvoiceDraft } from "./invoiceDraft";
import { InvoiceCamera } from "./InvoiceCamera";
import { InvoiceReview } from "./InvoiceReview";
import styles from "./InvoiceDetail.module.css";

type Step = { kind: "camera" | "reading" } | { kind: "review"; draft: InvoiceDraft };

interface FootProps {
  step: Step;
  onAgain: () => void;
  onSave: (draft: InvoiceDraft) => void;
  onClose: () => void;
}

const Foot = ({ step, onAgain, onSave, onClose }: FootProps): JSX.Element => {
  if (step.kind !== "review")
    return (
      <>
        <span class={styles.spacer} />
        <Button variant="plain" onClick={onClose}>
          Cancelar
        </Button>
      </>
    );
  return (
    <>
      <Button variant="plain" onClick={onAgain}>
        <Icon name="camera" size="s" />
        Sacarla de nuevo
      </Button>
      <span class={styles.spacer} />
      <Button variant="soft" onClick={() => onSave(step.draft)}>
        Guardar
      </Button>
    </>
  );
};

// «Fotografiar una factura»: the photo, its reading and the review; saved to be paid or already paid
// (docs/ux/maqueta invoices.html addInvoice).
export const AddInvoice = (): JSX.Element | null => {
  const invoices = useInvoices();
  const [step, setStep] = useState<Step>({ kind: "camera" });
  // Closed while reading: the reading that comes back late is dropped.
  const visit = useRef(0);
  if (!invoices.isAdding.value) return null;
  const close = (): void => {
    invoices.isAdding.value = false;
    visit.current += 1;
    setStep({ kind: "camera" });
  };
  const shoot = (): void => {
    const shot = visit.current;
    setStep({ kind: "reading" });
    void readInvoice().then(
      (read) => shot === visit.current && setStep({ kind: "review", draft: draftOf(read) }),
    );
  };
  const save = (draft: InvoiceDraft): void => {
    close();
    invoices.add(readOf(draft), draft.isPaid ? draft.paidDate : null);
  };
  return (
    <Overlay
      title={step.kind === "review" ? "Revisá la factura" : "Sacarle una foto a la factura"}
      icon="camera"
      foot={<Foot step={step} onAgain={() => setStep({ kind: "camera" })} onSave={save} onClose={close} />}
      onClose={close}
    >
      {step.kind === "review" ? (
        <InvoiceReview draft={step.draft} onChange={(draft) => setStep({ kind: "review", draft })} />
      ) : (
        <InvoiceCamera isTaken={step.kind === "reading"} onShoot={shoot} />
      )}
    </Overlay>
  );
};
