// The one card of the page: a title and what there is to read or do. A text alone is a paragraph.
import type { ComponentChildren, JSX } from "preact";
import styles from "../ReceiptPage.module.css";

export const PageMessage = ({
  title,
  children,
}: {
  title: string;
  children: ComponentChildren;
}): JSX.Element => (
  <section class={styles.card} aria-live="polite">
    <h1 class={styles.title}>{title}</h1>
    {typeof children === "string" ? <p>{children}</p> : children}
  </section>
);
