// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { ImportDetail } from "./ImportDetail";
import { ImportsCard } from "./ImportsCard";
import styles from "./HistoryDesktop.module.css";

// The imports on the left; on the right, what the chosen one changed against the previous list of the
// same supplier (docs/ux/maqueta/desktop/price-history).
export const HistoryDesktop = (): JSX.Element => (
  <div class={styles.ph}>
    <ImportsCard />
    <ImportDetail />
  </div>
);
