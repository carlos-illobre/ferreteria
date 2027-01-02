// RF-US-06: the phone is connected.
import type { JSX } from "preact";
import styles from "./BarcodeScanner.module.css";

export const LinkedMark = (): JSX.Element => (
  <span class={styles.linked}>
    <span class={styles.dot} />
    Conectado
  </span>
);
