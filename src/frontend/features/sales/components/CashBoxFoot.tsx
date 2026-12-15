// CU-10 RF-VE-09 RF-VE-13
import type { JSX } from "preact";
import { useSales } from "../useSales";
import { CashButton } from "./CashButton";
import text from "./salesText.module.css";
import styles from "./CashBox.module.css";

// The button at the bottom of the card, and how often it is used.
export const CashBoxFoot = (): JSX.Element => (
  <div class={styles.foot}>
    <CashButton hasIcon />
    <span class={`${text.quieter} ${styles.footNote}`}>
      {useSales().day.value.opening
        ? "Se cierra una vez por día, al terminar"
        : "Se abre una vez por día, al empezar"}
    </span>
  </div>
);
