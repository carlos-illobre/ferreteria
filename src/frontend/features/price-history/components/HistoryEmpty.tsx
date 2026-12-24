// CU-04 RF-LP-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty } from "@modules/ui-kit/client/ui/index";
import { useHistory } from "../useHistory";
import styles from "./HistoryEmpty.module.css";

// No import yet, or the supplier's first list: nothing to compare with (P-12b «Estados»).
export const HistoryEmpty = (): JSX.Element => {
  const open = useHistory().open.value;
  return (
    <div class={styles.middle}>
      {open ? (
        <Empty icon="file-spreadsheet" title={`Primera lista de ${open.supplier}`}>
          <div class={text.quiet}>
            {`${countText(open.productCount, "producto", { hasThousands: true })}. Todavía no hay una anterior para comparar: cuando llegue la próxima se ve qué cambió.`}
          </div>
        </Empty>
      ) : (
        <Empty icon="history" title="Todavía no hay importaciones">
          <div class={text.quiet}>
            Cuando importes la primera lista de un proveedor, sus precios empiezan a guardarse acá.
          </div>
        </Empty>
      )}
    </div>
  );
};
