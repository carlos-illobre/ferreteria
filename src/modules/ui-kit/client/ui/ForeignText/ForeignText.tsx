// S5 UI-3 UI-4: a text somebody else wrote (a file name, a product, what a report says), drawn safely: without the
// marks that turn its direction, isolated from the text around it, and broken anywhere when a word does not fit.
import type { JSX } from "preact";
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";
import styles from "./ForeignText.module.css";

export const ForeignText = ({
  children,
  class: className = "",
}: {
  children: string;
  class?: string | undefined;
}): JSX.Element => <bdi class={`${styles.foreign} ${className}`}>{withoutDirectionMarks(children)}</bdi>;
