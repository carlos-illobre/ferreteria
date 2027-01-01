// CU-10 RF-VE-05 RF-GE-08 RF-GE-09 RF-GE-10, ADR-0034 §9
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Disclosure, Icon } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { UnreadPhoto } from "@domain/ReceiptUpload/UnreadPhoto";
import type { NotebookPage } from "@shared/sales/types";
import { keepRead, readPhoto } from "../paperReading";
import { seenOnSheet } from "../paperSeen";
import { stageSaid } from "../paperStage";
import { useSales } from "../useSales";
import type { Paper } from "../createPaper";
import { Notebook } from "./Notebook";
import { PaperReading } from "./PaperReading";
import sheet from "./PaperDialog.module.css";
import styles from "./PaperReading.module.css";

// «Cargar a mano»: the sheet stays as it is and its first product takes the cursor.
const toSheet = (paper: Paper): void => {
  paper.photo.value = "none";
  requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`.${sheet.rows} input`)?.focus());
};

// RF-GE-08 and RF-GE-09: why the page is not read, and the way out.
const Problem = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const { customers } = useSales().data;
  if (paper.photo.value === "failed")
    return (
      <ReadProblem
        kind="failed"
        onRetry={() => void readPhoto(paper, customers)}
        onManual={() => toSheet(paper)}
      />
    );
  return aiSpend.value === "over" && paper.photo.value === "none" ? <ReadProblem kind="over" /> : null;
};

// What a screen reader hears of the reading: other words than the ones in sight, not to be found twice.
const saidOf = (paper: Paper): string => {
  const { photo, stage, page } = paper;
  if (photo.value === "reading") return stageSaid(stage.value);
  if (photo.value === "cut")
    return `La lectura se cortó con ${countText(seenOnSheet(paper).length, "venta")}.`;
  return `Listo: ${countText((page.value as NotebookPage).lines.length, "venta")}.`;
};

interface CutProps {
  onRetry: () => void;
  // «Dejar lo leído»; none: nothing was.
  onKeep: (() => void) | null;
}

// RF-GE-09: some sales are on the sheet, and may not be all. Until it is answered, another photo is of this same page.
const Cut = ({ onRetry, onKeep }: CutProps): JSX.Element => (
  <span class={styles.reading}>
    <span class={styles.stage}>
      <Icon name="circle-alert" size="s" class={styles.alert} />
      <span class={styles.text}>Se cortó: pueden faltar ventas</span>
    </span>
    <span class={styles.actions}>
      {onKeep && (
        <Button variant="plain" size="sm" onClick={onKeep}>
          Dejar lo leído
        </Button>
      )}
      <Button variant="soft" size="sm" onClick={onRetry}>
        Reintentar
      </Button>
    </span>
  </span>
);

const Read = ({ page }: { page: NotebookPage }): JSX.Element => (
  <Disclosure summary={`Se leyeron ${countText(page.lines.length, "venta")} · revisalas`}>
    <Notebook page={page} />
  </Disclosure>
);

// How the page goes, in one row of always the same height: the sheet under it never moves.
const Strip = ({ paper }: { paper: Paper }): JSX.Element => {
  const { customers } = useSales().data;
  const strip = useRef<HTMLDivElement>(null);
  // Its button goes away: the cursor stays in the row, not lost out of the window.
  const answer = (act: () => void) => () => {
    strip.current?.focus();
    act();
  };
  const row = (): JSX.Element | null => {
    const page = paper.page.value;
    if (paper.photo.value === "reading")
      return <PaperReading paper={paper} onStop={answer(() => paper.stopReading.value?.())} />;
    if (paper.photo.value !== "cut") return page && <Read page={page} />;
    const onKeep = paper.seen.value.length ? answer(() => keepRead(paper)) : null;
    return <Cut onRetry={answer(() => void readPhoto(paper, customers))} onKeep={onKeep} />;
  };
  return (
    <div ref={strip} class={styles.strip} tabIndex={-1}>
      <span class={styles.said} role="status">
        {saidOf(paper)}
      </span>
      {row()}
    </div>
  );
};

const withStrip = new Set(["reading", "cut", "read"]);

// Not read (no AI chosen, RF-GE-10): the photo in sight, to type the sales from it.
export const PaperPhoto = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const file = paper.file.value;
  if (withStrip.has(paper.photo.value)) return <Strip paper={paper} />;
  return paper.photo.value === "unread" && file ? <UnreadPhoto photo={file} /> : <Problem paper={paper} />;
};
