// CU-15 CU-18 RF-RE-03 RF-GE-07 RF-GE-09 RF-GE-10, ADR-0034 §9
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { Button, Icon, Meter, Tile } from "@modules/ui-kit/client/ui/index";
import type { FormReading } from "../LiveReading/formReading";
import { liveText, type LiveWords } from "../LiveReading/liveStage";
import { aiSpend, isUnread, type AiSpend } from "./aiSpend";
import { ReadProblem } from "./ReadProblem";
import { ReceiptText } from "./ReceiptText";
import { ReceiptUpload } from "./ReceiptUpload";
import { UnreadPhoto } from "./UnreadPhoto";
import styles from "./ReceiptUpload.module.css";

type Reading = FormReading<File, { readingId: string | null }>;

export interface ReceiptReadingProps {
  reading: Reading;
  // A photo given: also another one, in place of the one before.
  onFile: (file: File) => void;
  // The receipt taken out: what was read stays, to correct it by hand.
  onRemove: () => void;
  // «Cargar a mano»: the box goes back to the start; the screen takes the user to its form.
  onManual: () => void;
  spend?: AiSpend;
}

const words: LiveWords = { looking: "Mirando el comprobante…", one: "" };

// How the reading goes, and the way to stop waiting for it.
const Now = ({ reading }: { reading: Reading }): JSX.Element => {
  const stage = reading.stage.value;
  return (
    <div class={styles.box}>
      <Tile icon="scan-text" tone="action" class={styles.pulse} />
      <span class={styles.grow}>
        <span class={styles.title} role="status">
          {liveText(stage, words)}
        </span>
        <span class={styles.under}>
          {stage.kind === "sending" ? (
            <Meter class={styles.bar} value={stage.percent} />
          ) : (
            <span class={styles.quieter}>{reading.photo.value?.name}</span>
          )}
        </span>
      </span>
      {!isUnread() && (
        <Button variant="plain" size="sm" class={styles.stop} onClick={reading.stop}>
          Dejar de leer
        </Button>
      )}
    </div>
  );
};

// RF-GE-07: once read, only its name; the photo is not kept, and the box does not say it is. Not read, because no AI is chosen, it is in
// sight to type its data (RF-GE-10).
const Read = ({
  photo,
  spend = aiSpend.value,
  onRemove,
}: {
  photo: File;
  spend: AiSpend | undefined;
  onRemove: () => void;
}): JSX.Element =>
  spend === "notChosen" ? (
    <div class={styles.unread}>
      <UnreadPhoto photo={photo} />
      <Button variant="plain" size="sm" icon="x" onClick={onRemove}>
        Sacar la foto
      </Button>
    </div>
  ) : (
    <div class={styles.box}>
      <Tile icon="check" tone="success" class={styles.pop} />
      <ReceiptText title="Se leyó el comprobante. Revisá que esté bien." note={photo.name} />
      <Button
        variant="plain"
        size="sm"
        isIcon
        label="Sacar el comprobante"
        tip="Sacar el comprobante"
        onClick={onRemove}
      >
        <Icon name="x" size="s" />
      </Button>
    </div>
  );

const Box = (props: ReceiptReadingProps): JSX.Element => {
  const { reading, onFile, spend } = props;
  const [step, photo] = [reading.step.value, reading.photo.value];
  if (!photo || step === "none") return <ReceiptUpload photoOf="receipt" spend={spend} onFile={onFile} />;
  if (step === "reading") return <Now reading={reading} />;
  if (step === "read") return <Read photo={photo} spend={spend} onRemove={props.onRemove} />;
  return <ReadProblem kind={step} onRetry={() => void reading.read()} onManual={props.onManual} />;
};

// A receipt that is uploaded and read (a photo or a file), seen while it is: its data fills the form by itself, and the
// user only checks it. Optional: without it, by hand. From the photo on it is never shorter than it was: the form under it does not
// move while one types.
export const ReceiptReading = (props: ReceiptReadingProps): JSX.Element => {
  const place = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const take = (file: File): void => {
    setHeight(place.current?.offsetHeight ?? 0);
    props.onFile(file);
  };
  const isTaken = props.reading.step.value !== "none";
  return (
    <div ref={place} class={styles.place} style={isTaken ? { minHeight: `${height}px` } : undefined}>
      <Box {...props} onFile={take} />
    </div>
  );
};
