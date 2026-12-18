// The buttons of a foot one under the other, full width: Page and Overlay isFootStacked.
import type { ComponentChildren, JSX } from "preact";
import styles from "./FootStack.module.css";

export const FootStack = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <div class={styles.stack}>{children}</div>
);
