// CU-10 RF-VE-05
import { Fragment, type JSX } from "preact";
import type { NotebookPage } from "@shared/sales/types";
import styles from "./Notebook.module.css";
import { Written } from "./Written";

export interface NotebookProps {
  page: NotebookPage;
}

// What the notebook page says.
export const Notebook = ({ page }: NotebookProps): JSX.Element => (
  <div class={styles.nb}>
    {page.head}
    {page.lines.map(({ written }) => (
      <Fragment key={written}>
        <br />
        <Written line={written} />
      </Fragment>
    ))}
  </div>
);
