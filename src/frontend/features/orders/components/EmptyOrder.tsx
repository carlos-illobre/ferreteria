// CU-12 RF-IN-07
import type { JSX } from "preact";
import { Empty } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./OrderLinesTable.module.css";

// Nothing yet: search or add the suggested ones.
export const EmptyOrder = (): JSX.Element => (
  <div class={styles.empty}>
    <Empty icon="clipboard-list" title="El pedido está vacío">
      <div class={text.quiet}>Buscá productos o sumá los sugeridos</div>
    </Empty>
  </div>
);
