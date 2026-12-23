// CU-10 RF-VE-05 RF-GE-08 RF-GE-09 RF-GE-10
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { UnreadPhoto } from "@domain/ReceiptUpload/UnreadPhoto";
import { readPhoto } from "../paperReading";
import { useSales } from "../useSales";
import type { Paper } from "../createPaper";
import { Notebook } from "./Notebook";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isUnread, SAVING_PHOTO } from "@domain/ReceiptUpload/aiSpend";
import styles from "./PaperDialog.module.css";

// «Cargar a mano»: the sheet stays as it is and its first product takes the cursor.
const toSheet = (paper: Paper): void => {
  paper.photo.value = "none";
  requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`.${styles.rows} input`)?.focus());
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

// The page while it is read; then folded, saying how many sales were read.
const ReadPage = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const page = paper.page.value;
  if (paper.photo.value === "failed" || !page) return <Problem paper={paper} />;
  if (paper.photo.value === "reading")
    return (
      <div class={styles.photoRow}>
        <Notebook page={page} isReading isShort />
        <span class={text.quiet}>{isUnread() ? SAVING_PHOTO : "Leyendo la hoja…"}</span>
      </div>
    );
  return (
    <Disclosure
      summary="La foto"
      value={`Se leyeron ${countText(page.lines.length, "venta")} · revisá las marcadas`}
    >
      <Notebook page={page} />
    </Disclosure>
  );
};

// Not read (no AI chosen, RF-GE-10): the photo in sight, to type the sales from it.
export const PaperPhoto = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const file = paper.file.value;
  return paper.photo.value === "unread" && file ? <UnreadPhoto photo={file} /> : <ReadPage paper={paper} />;
};
