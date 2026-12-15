import type { ComponentChildren, JSX } from "preact";
import styles from "./FootStack.module.css";

// The buttons of a foot one under the other, full width: Page and Overlay isFootStacked. Replaces the
// `.foot` wrappers of catalog ProductPage, anomalies AnomalyPage, feedback ReportPage and login LoginSheets.
export const FootStack = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <div class={styles.stack}>{children}</div>
);
