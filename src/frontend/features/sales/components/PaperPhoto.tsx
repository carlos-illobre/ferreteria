// CU-10 RF-VE-05 RF-GE-08 RF-GE-09 RF-GE-10, ADR-0034 §9
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import { ReadingStrip } from "@domain/LiveReading/ReadingStrip";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { UnreadPhoto } from "@domain/ReceiptUpload/UnreadPhoto";
import type { NotebookPage } from "@shared/sales/types";
import { keepRead, readPhoto } from "../paperReading";
import { seenSales } from "../paperSeen";
import { pageWords, stageSaid } from "../paperStage";
import { useSales } from "../useSales";
import type { Paper } from "../createPaper";
import { Notebook } from "./Notebook";
import sheet from "./PaperDialog.module.css";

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
  if (photo.value === "cut") return `La lectura se cortó con ${countText(seenSales(paper).length, "venta")}.`;
  return `Listo: ${countText((page.value as NotebookPage).lines.length, "venta")}.`;
};

const Read = ({ page }: { page: NotebookPage }): JSX.Element => (
  <Disclosure summary={`Se leyeron ${countText(page.lines.length, "venta")} · revisalas`}>
    <Notebook page={page} />
  </Disclosure>
);

// How the page goes. Cut, until it is answered another photo is of this same page.
const Strip = ({ paper }: { paper: Paper }): JSX.Element => {
  const { customers } = useSales().data;
  const page = paper.page.value;
  const state = paper.photo.value;
  return (
    <ReadingStrip
      state={state === "reading" || state === "cut" ? state : "read"}
      stage={paper.stage.value}
      words={pageWords}
      said={saidOf(paper)}
      cutText="Se cortó: pueden faltar ventas"
      onStop={() => paper.stopReading.value?.()}
      onRetry={() => void readPhoto(paper, customers)}
      onKeep={paper.seen.value.length ? () => keepRead(paper) : null}
    >
      {page && <Read page={page} />}
    </ReadingStrip>
  );
};

const withStrip = new Set(["reading", "cut", "read"]);

// Not read (no AI chosen, RF-GE-10): the photo in sight, to type the sales from it.
export const PaperPhoto = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const file = paper.file.value;
  if (withStrip.has(paper.photo.value)) return <Strip paper={paper} />;
  return paper.photo.value === "unread" && file ? <UnreadPhoto photo={file} /> : <Problem paper={paper} />;
};
