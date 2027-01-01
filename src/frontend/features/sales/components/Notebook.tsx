// CU-10 RF-VE-05
import { Fragment, type JSX } from "preact";
import type { NotebookPage } from "@shared/sales/types";
import styles from "./Notebook.module.css";
import { Written } from "./Written";

export interface NotebookProps {
  page: NotebookPage;
  isReading?: boolean;
  isShort?: boolean;
}

// The photo of the notebook page, with a line that sweeps it while it is read.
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
