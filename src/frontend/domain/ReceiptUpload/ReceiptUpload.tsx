// CU-13 CU-15 CU-18 RF-CO-02 RF-CO-04 RF-RE-03 RF-GE-07 RF-GE-08 RF-GE-09 (Constitución 6: the data comes
// from the receipt, not typed)
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Tile, useViewport } from "@lib/ui/index";
import { aiSpend, type AiSpend } from "./aiSpend";
import { PickFile } from "./PickFile";
import { ReadProblem } from "./ReadProblem";
import { SpendNear } from "./SpendNear";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptUploadProps {
  // Reads the file and fills the form with what it says; the box says «Leyendo…» meanwhile. A rejection
  // (it failed or did not answer in 30 s) offers «Reintentar» and «Cargar a mano».
  onRead: (file: File) => Promise<void>;
  // The receipt taken out: what was read stays, to correct it by hand.
  onRemove?: () => void;
  // «Cargar a mano» after a failure: the box goes back to the start; the screen takes the user to its form.
  onManual?: () => void;
  // The month's AI spending (RF-GE-08); by default, the current one.
  spend?: AiSpend;
  title?: string;
  hint?: string;
  // While it is read, and once read («la factura» in Facturas).
  readingText?: string;
  readText?: string;
}

type Step = { kind: "idle" } | { kind: "reading" | "read" | "failed"; file: File };

interface TextProps {
  title: string;
  note: string;
}

const Text = ({ title, note }: TextProps): JSX.Element => (
  <span class={styles.grow}>
    <span class={styles.title}>{title}</span>
    <br />
    <span class={styles.quieter}>{note}</span>
  </span>
);

interface IdleProps {
  title: string;
  hint: string;
  spend: AiSpend;
  onFile: (file: File) => void;
}

const Idle = ({ title, hint, spend, onFile }: IdleProps): JSX.Element => (
  <>
    <Tile icon="receipt-text" tone="muted" />
    <span class={styles.grow}>
      <Text title={title} note={hint} />
      <SpendNear spend={spend} class={styles.near} />
    </span>
    <PickFile accept="image/*" isCamera variant="soft" onFile={onFile}>
      <Icon name="camera" size="s" />
      Sacarle una foto
    </PickFile>
    {!useViewport().isPhone.value && (
      <PickFile accept="image/*,application/pdf" variant="plain" onFile={onFile}>
        <Icon name="upload" size="s" />
        Subir un archivo
      </PickFile>
    )}
  </>
);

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
    return <Idle title={props.title} hint={props.hint} spend={spend} onFile={onFile} />;
  if (step.kind === "reading")
    return (
      <>
        <Tile icon="scan-text" tone="action" class={styles.pulse} />
        <Text title={props.readingText} note={step.file.name} />
      </>
    );
  return (
    <>
      <Tile icon="check" tone="success" class={styles.pop} />
      <Text title={props.readText} note={step.file.name} />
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
  if (spend === "over" && step.kind === "idle") return <ReadProblem kind="over" />;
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
