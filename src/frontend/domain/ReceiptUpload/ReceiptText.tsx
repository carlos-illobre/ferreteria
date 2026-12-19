// CU-18: the two lines of the receipt's box, its title and a quieter note.
import type { JSX } from "preact";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptTextProps {
  title: string;
  note: string;
}

export const ReceiptText = ({ title, note }: ReceiptTextProps): JSX.Element => (
  <span class={styles.grow}>
    <span class={styles.title}>{title}</span>
    <br />
    <span class={styles.quieter}>{note}</span>
  </span>
);
