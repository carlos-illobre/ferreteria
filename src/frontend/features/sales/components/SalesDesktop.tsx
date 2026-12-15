// CU-10 RF-VE-09 RF-VE-12
import type { JSX } from "preact";
import { CashBox } from "./CashBox";
import { SalesStats } from "./SalesStats";
import { SalesTable } from "./SalesTable";
import { SalesTools } from "./SalesTools";
import styles from "./SalesDesktop.module.css";

// The day's numbers, its sales with their filters and, at the side, the cash register
// (docs/ux/maqueta/desktop/sales).
export const SalesDesktop = (): JSX.Element => (
  <div class={styles.sl}>
    <div class={styles.left}>
      <SalesStats />
      <SalesTools />
      <SalesTable />
    </div>
    <CashBox />
  </div>
);
