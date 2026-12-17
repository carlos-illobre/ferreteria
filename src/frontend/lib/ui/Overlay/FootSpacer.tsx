// Pushes what follows it to the end of a dialog's foot; nothing in a phone sheet.
import type { JSX } from "preact";
import styles from "./FootSpacer.module.css";

export const FootSpacer = (): JSX.Element => <span class={styles.spacer} />;
