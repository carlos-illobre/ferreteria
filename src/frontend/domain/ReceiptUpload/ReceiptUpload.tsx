// CU-13 CU-15 RF-CO-02 RF-CO-04 RF-RE-03 (Constitución 6: the data comes from the receipt, not typed)
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Icon, Tile, useViewport } from "@lib/ui/index";
import { PickFile } from "./PickFile";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptUploadProps {
  // Reads the file and fills the form with what it says; the box says «Leyendo…» meanwhile.
  onRead: (file: File) => Promise<void>;
  // The receipt taken out: what was read stays, to correct it by hand.
  onRemove?: () => void;
  // What is kept of it once read («queda guardado con el costo»).
  keptNote: string;
  title?: string;
  hint?: string;
  // While it is read, and once read («la factura» in Facturas).
  readingText?: string;
  readText?: string;
}

type Step = { kind: "idle" } | { kind: "reading" | "read"; name: string };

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
  onFile: (file: File) => void;
}

const Idle = ({ title, hint, onFile }: IdleProps): JSX.Element => (
  <>
    <Tile icon="receipt-text" tone="muted" />
    <Text title={title} note={hint} />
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

const StepView = ({ step, onFile, onClear, ...given }: StepViewProps): JSX.Element => {
  const props = { ...DEFAULTS, ...given };
  if (step.kind === "idle") return <Idle title={props.title} hint={props.hint} onFile={onFile} />;
  if (step.kind === "reading")
    return (
      <>
        <Tile icon="scan-text" tone="action" class={styles.pulse} />
        <Text title={props.readingText} note={step.name} />
      </>
    );
  return (
    <>
      <Tile icon="check" tone="success" class={styles.pop} />
      <Text title={props.readText} note={`${step.name} · ${props.keptNote}`} />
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
// user only checks it (docs/ux/maqueta/desktop/expenses «Comprobante»). Optional: without it, by hand.
export const ReceiptUpload = (props: ReceiptUploadProps): JSX.Element => {
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const read = (file: File): void => {
    setStep({ kind: "reading", name: file.name });
    void props.onRead(file).then(() => setStep({ kind: "read", name: file.name }));
  };
  const clear = (): void => {
    setStep({ kind: "idle" });
    props.onRemove?.();
  };
  return (
    <div class={styles.box}>
      <StepView {...props} step={step} onFile={read} onClear={clear} />
    </div>
  );
};
