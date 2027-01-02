// RF-VE-18: «Se vende por Kilos ▾», in the product's window and page and in the phone's line.
import type { JSX } from "preact";
import { SaleUnitPick, type SaleUnitPickProps } from "./SaleUnitPick";
import styles from "./SaleUnitPick.module.css";

export const SaleUnitField = (props: SaleUnitPickProps): JSX.Element => (
  <div class={styles.field}>
    Se vende por <SaleUnitPick {...props} />
  </div>
);
