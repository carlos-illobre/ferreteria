// CU-17 RF-EM-03
import type { JSX } from "preact";
import styles from "./ShotDrawing.module.css";

export interface ShotDrawingProps {
  name: string;
  // Its place among the report's captures: each of three draws another layout.
  index: number;
  // big: in the side card, with a larger name; zoom: the whole width of the zoom dialog.
  size?: "small" | "big" | "zoom";
}

// A capture of a report, drawn as a sketch of the screen with its name (fb.js shotHtml); the same
// drawing as the report dialog's (app/frame/ReportShots), which a feature cannot import.
export const ShotDrawing = ({ name, index, size = "small" }: ShotDrawingProps): JSX.Element => (
  <figure class={`${styles.shot} ${styles[`v${index % 3}`] ?? ""} ${styles[size] ?? ""}`}>
    <span class={styles.side} />
    <span class={styles.head} />
    <span class={styles.a} />
    <span class={styles.b} />
    <span class={styles.c} />
    <figcaption>{name}</figcaption>
  </figure>
);
