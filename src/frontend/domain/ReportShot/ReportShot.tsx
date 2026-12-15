import type { JSX } from "preact";
import styles from "./ReportShot.module.css";

export interface ReportShotProps {
  // What the capture shows («Vender», «Imagen 1»), written on it.
  name: string;
  // Its place among the report's captures: each one gets a different fake drawing.
  index: number;
  // As wide as its box (the detail of a report), instead of a small thumbnail.
  isBig?: boolean;
}

// A report's capture, drawn as a fake screen (docs/ux/maqueta/fb.js shotHtml, fb.css .fb-shot).
export const ReportShot = ({ name, index, isBig }: ReportShotProps): JSX.Element => (
  <figure class={`${styles.shot} ${styles[`v${index % 3}`] ?? ""} ${isBig ? styles.big : ""}`}>
    <span class={styles.side} />
    <span class={styles.head} />
    <span class={styles.a} />
    <span class={styles.b} />
    <span class={styles.c} />
    <figcaption>{name}</figcaption>
  </figure>
);
