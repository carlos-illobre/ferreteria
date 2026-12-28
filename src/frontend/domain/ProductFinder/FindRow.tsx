// CU-06 CU-09 CU-11 CU-12 RF-VE-01 RF-US-06
import type { ComponentChildren, JSX } from "preact";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { ScanButton } from "../BarcodeScanner/ScanButton";
import styles from "./FindRow.module.css";

export interface FindRowProps {
  // The finder (ProductFinder) or the search (SearchField) between the scan button and the «?».
  children: ComponentChildren;
  // The «?» (a <Help>): computer only.
  help?: ComponentChildren;
  // 10 px between them on the phone.
  isRoomy?: boolean;
  // The data-shortcut of its scan button.
  scanShortcut?: string;
  onScan: () => void;
}

// Scan on the left of the search, its «?» on the right (sell, count, order, catalog).
export const FindRow = ({ children, help, isRoomy, scanShortcut, onScan }: FindRowProps): JSX.Element => (
  <div class={`${styles.row} ${isRoomy ? styles.roomy : ""}`}>
    <ScanButton shortcut={scanShortcut} onScan={onScan} />
    <div class={styles.grow}>{children}</div>
    {!useViewport().isPhone.value && help}
  </div>
);
