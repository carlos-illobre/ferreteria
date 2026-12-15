// CU-15 RF-RE-03
import type { JSX } from "preact";
import text from "@lib/theme/text.module.css";
import { Empty, Table } from "@lib/ui/index";
import styles from "./NoCosts.module.css";

// The month just started: only the recurring ones, waiting to be confirmed (in the table's card).
export const NoCosts = (): JSX.Element => (
  <Table
    columns={[]}
    empty={
      <Empty icon="wallet" title="Todavía no hay costos este mes">
        <div class={text.quiet}>Los que se repiten esperan para confirmarlos.</div>
      </Empty>
    }
    class={styles.box}
  />
);
