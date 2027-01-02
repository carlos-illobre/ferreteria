// CU-13 RF-CO-02 RF-GE-09, ADR-0034 §9: how the reading of the delivery note goes, over its lines.
import type { JSX } from "preact";
import { linesText, liveSaid, type LiveWords } from "@domain/LiveReading/liveStage";
import { ReadingStrip } from "@domain/LiveReading/ReadingStrip";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { readLines } from "../noteSheet";
import { useReceive } from "../useReceive";
import styles from "./NoteStrip.module.css";
import type { ReceiveStore } from "../ReceiveContext";

export const noteWords: LiveWords = { looking: "Mirando el remito…", one: "renglón", many: "renglones" };

// Read, or left as it was cut; and whether the lines of another delivery note went.
const readText = (receive: ReceiveStore): string => {
  const [count, dropped] = [linesText(readLines(receive).length, noteWords), receive.dropped.value];
  if (dropped) return `Se leyeron ${count}. Era otro remito: salieron los ${dropped} de antes`;
  return receive.sheet.value === "kept"
    ? `Quedaron ${count} de un remito cortado: sumá los que falten`
    : `Se leyeron ${count} · revisalos`;
};

const saidOf = (receive: ReceiveStore): string => {
  if (receive.step.value === "reading") return liveSaid(receive.stage.value, noteWords);
  const count = linesText(readLines(receive).length, noteWords);
  return receive.sheet.value === "cut" ? `La lectura se cortó con ${count}.` : `Listo: ${count}.`;
};

const stateOf = ({ step, sheet }: ReceiveStore): "reading" | "cut" | "read" | null => {
  if (step.value === "reading") return "reading";
  if (step.value !== "verify" || sheet.value === "none") return null;
  return sheet.value === "cut" ? "cut" : "read";
};

export interface NoteStripProps {
  class?: string | undefined;
}

export const NoteStrip = ({ class: className }: NoteStripProps): JSX.Element | null => {
  const receive = useReceive();
  const state = stateOf(receive);
  if (!state) return null;
  const isSome = readLines(receive).length > 0;
  return (
    <div class={className}>
      <ReadingStrip
        state={state}
        stage={receive.stage.value}
        words={noteWords}
        said={saidOf(receive)}
        cutText={isSome ? "Se cortó: pueden faltar renglones" : "No se leyó: cargalo a mano"}
        onStop={() => receive.stopReading.value?.()}
        onRetry={() => void receive.read()}
        onKeep={isSome ? receive.keep : null}
      >
        <span class={`${text.quiet} ${styles.read}`}>{readText(receive)}</span>
      </ReadingStrip>
    </div>
  );
};
