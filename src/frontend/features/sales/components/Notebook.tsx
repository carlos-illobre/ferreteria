// CU-10 RF-VE-05
import { Fragment, type JSX } from "preact";
import type { NotebookPage } from "../mocks/notebookPage";
import styles from "./Notebook.module.css";

export interface NotebookProps {
  page: NotebookPage;
  isReading?: boolean;
  isShort?: boolean;
}

// What could not be read («1?00») is faded.
const Written = ({ line }: { line: string }): JSX.Element => (
  <>
    {line.split(/(\S*\?\S*)/).map((part, index) => (
      <Fragment key={index}>{part.includes("?") ? <span class={styles.dim}>{part}</span> : part}</Fragment>
    ))}
  </>
);

// The photo of the notebook page, with a line that sweeps it while it is read (sales.html nbHtml).
export const Notebook = ({ page, isReading, isShort }: NotebookProps): JSX.Element => (
  <div class={`${styles.nb} ${isShort ? styles.short : ""}`}>
    {page.head}
    {page.lines.map(({ written }) => (
      <Fragment key={written}>
        <br />
        <Written line={written} />
      </Fragment>
    ))}
    {isReading && <span class={styles.scanline} />}
  </div>
);
