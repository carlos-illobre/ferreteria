// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Empty } from "@lib/ui/index";
import text from "./expensesText.module.css";
import styles from "./NoCosts.module.css";

// The month just started: only the recurring ones, waiting to be confirmed.
export const NoCosts = (): JSX.Element => (
  <div class={styles.box}>
    <Empty icon="wallet" title="Todavía no hay costos este mes">
      <div class={text.quiet}>Los que se repiten esperan para confirmarlos.</div>
    </Empty>
  </div>
);
