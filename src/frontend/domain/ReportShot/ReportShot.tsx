import type { JSX } from "preact";
import styles from "./ReportShot.module.css";

export interface ReportShotProps {
  // What the capture shows («Vender», «Imagen 1»), written on it.
  name: string;
  // Its image; without one (the mocks) a fake screen is drawn.
  url?: string | null;
  // Its place among the report's captures: each fake drawing is different.
  index: number;
  // As wide as its box (the detail of a report), instead of a small thumbnail.
  isBig?: boolean;
}

const FakeScreen = (): JSX.Element => (
  <>
    <span class={styles.side} />
    <span class={styles.head} />
    <span class={styles.a} />
    <span class={styles.b} />
    <span class={styles.c} />
  </>
);

// A report's capture: its image, or a fake screen drawn in its place.
export const ReportShot = ({ name, url, index, isBig }: ReportShotProps): JSX.Element => (
  <figure class={`${styles.shot} ${styles[`v${index % 3}`] ?? ""} ${isBig ? styles.big : ""}`}>
    {url ? <img class={styles.image} src={url} alt="" /> : <FakeScreen />}
    <figcaption>{name}</figcaption>
  </figure>
);
