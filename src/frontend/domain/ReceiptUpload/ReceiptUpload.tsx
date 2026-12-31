// CU-13 CU-15 CU-18 RF-CO-02 RF-CO-04 RF-RE-03 RF-GE-07 RF-GE-08 RF-GE-09 RF-GE-10 (Constitución 6: the data
// comes from the receipt, not typed)
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Tile } from "@modules/ui-kit/client/ui/index";
import type { DocumentKind } from "@shared/reading/types";
import { aiSpend, SAVING_PHOTO, type AiSpend } from "./aiSpend";
import { ReadProblem } from "./ReadProblem";
import { ReceiptIdle } from "./ReceiptIdle";
import { ReceiptText } from "./ReceiptText";
import { UnreadPhoto } from "./UnreadPhoto";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptUploadProps {
  // Reads the file and fills the form with what it says; the box says «Leyendo…» meanwhile. A rejection
  // (it failed or did not answer in 30 s) offers «Reintentar» and «Cargar a mano».
  onRead: (file: File) => Promise<void>;
  // The receipt taken out: what was read stays, to correct it by hand.
  onRemove?: () => void;
  // «Cargar a mano» after a failure: the box goes back to the start; the screen takes the user to its form.
  onManual?: () => void;
  // The month's AI spending (RF-GE-08), or no AI chosen (RF-GE-10: the photo stays in sight, not read); by
  // default, the current one.
  spend?: AiSpend;
  title?: string;
  hint?: string;
  // While it is read, and once read («la factura» in Facturas).
  readingText?: string;
  readText?: string;
  // What the camera takes (RF-GE-19); without it, only a saved image: the screen has the camera elsewhere.
  photoOf?: DocumentKind;
  // The data-shortcut of «Subir un archivo».
  fileShortcut?: string;
}

type Step = { kind: "idle" } | { kind: "reading" | "read" | "failed"; file: File };

interface StepViewProps extends ReceiptUploadProps {
  step: Step;
  spend: AiSpend;
  onFile: (file: File) => void;
  onClear: () => void;
}

// The texts of a receipt; a screen may name it otherwise («la factura»).
const DEFAULTS = {
  title: "Factura o comprobante",
  hint: "Se leen los datos y se completan solos",
  readingText: "Leyendo el comprobante…",
  readText: "Se leyó el comprobante. Revisá que esté bien.",
};

// RF-GE-07: once read, only its name; the photo is not kept, and the box does not say it is.
const StepView = ({ step, spend, onFile, onClear, ...given }: StepViewProps): JSX.Element => {
  const props = { ...DEFAULTS, ...given };
  if (step.kind === "idle")
    return (
      <ReceiptIdle
        title={props.title}
        hint={props.hint}
        photoOf={props.photoOf}
        fileShortcut={props.fileShortcut}
        spend={spend}
        onFile={onFile}
      />
    );
  if (step.kind === "reading")
    return (
      <>
        <Tile icon="scan-text" tone="action" class={styles.pulse} />
        <ReceiptText title={spend === "notChosen" ? SAVING_PHOTO : props.readingText} note={step.file.name} />
      </>
    );
  return (
    <>
      <Tile icon="check" tone="success" class={styles.pop} />
      <ReceiptText title={props.readText} note={step.file.name} />
      <Button
        variant="plain"
        size="sm"
        isIcon
        label="Sacar el comprobante"
        tip="Sacar el comprobante"
        onClick={onClear}
      >
        <Icon name="x" size="s" />
      </Button>
    </>
  );
};

// What the box gives way to: the month's AI cap used up (RF-GE-08), or the photo not read because no AI is chosen,
// in sight to type its data (RF-GE-10).
const instead = (spend: AiSpend, step: Step, onClear: () => void): JSX.Element | null => {
  if (spend === "over" && step.kind === "idle") return <ReadProblem kind="over" />;
  if (spend !== "notChosen" || step.kind !== "read") return null;
  return (
    <div class={styles.unread}>
      <UnreadPhoto photo={step.file} />
      <Button variant="plain" size="sm" icon="x" onClick={onClear}>
        Sacar la foto
      </Button>
    </div>
  );
};

// A receipt that is uploaded and read (a photo or a file): its data fills the form by itself, and the
// user only checks it. Optional: without it, by hand.
export const ReceiptUpload = (props: ReceiptUploadProps): JSX.Element => {
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const spend = props.spend ?? aiSpend.value;
  const read = (file: File): void => {
    setStep({ kind: "reading", file });
    props.onRead(file).then(
      () => setStep({ kind: "read", file }),
      () => setStep({ kind: "failed", file }),
    );
  };
  const clear = (): void => {
    setStep({ kind: "idle" });
    props.onRemove?.();
  };
  const other = instead(spend, step, clear);
  if (other) return other;
  if (step.kind === "failed")
    return (
      <ReadProblem
        kind="failed"
        onRetry={() => read(step.file)}
        onManual={() => {
          setStep({ kind: "idle" });
          props.onManual?.();
        }}
      />
    );
  return (
    <div class={styles.box}>
      <StepView {...props} step={step} spend={spend} onFile={read} onClear={clear} />
    </div>
  );
};
