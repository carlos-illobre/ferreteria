// CU-10 RF-VE-05
import { Fragment, type JSX } from "preact";
import styles from "./Notebook.module.css";

export interface WrittenProps {
  line: string;
}

// A line of the page as it was written: what could not be read («1?00») is faded.
export const Written = ({ line }: WrittenProps): JSX.Element => (
  <>
    {line.split(/(\S*\?\S*)/).map((part, index) => (
      <Fragment key={index}>{part.includes("?") ? <span class={styles.dim}>{part}</span> : part}</Fragment>
    ))}
  </>
);
