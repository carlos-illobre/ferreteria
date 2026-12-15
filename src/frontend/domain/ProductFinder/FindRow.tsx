// CU-06 CU-09 CU-11 CU-12 RF-VE-01 RF-US-06
import type { ComponentChildren, JSX } from "preact";
import { useViewport } from "@lib/ui/index";
import { ScanButton } from "../BarcodeScanner/ScanButton";
import styles from "./FindRow.module.css";

export interface FindRowProps {
  // The finder (ProductFinder) or the search (SearchField) between the scan button and the «?».
  children: ComponentChildren;
  // The «?» (a <Help>): computer only.
  help?: ComponentChildren;
  // 10 px between them on the phone (sell.html .ph-find).
  isRoomy?: boolean;
  onScan: () => void;
}

// Scan on the left of the search, its «?» on the right (docs/ux/maqueta sell.html .row, count.html,
// order.html #q, catalog.html). Replaces the rows of features/sell/components/FinderRow.tsx (isRoomy),
// features/orders/components/OrderFind.tsx, features/count/components/SearchRow.tsx and
// features/catalog/components/SearchRow.tsx (SearchField class grow no longer needed).
export const FindRow = ({ children, help, isRoomy, onScan }: FindRowProps): JSX.Element => (
  <div class={`${styles.row} ${isRoomy ? styles.roomy : ""}`}>
    <ScanButton onScan={onScan} />
    <div class={styles.grow}>{children}</div>
    {!useViewport().isPhone.value && help}
  </div>
);
