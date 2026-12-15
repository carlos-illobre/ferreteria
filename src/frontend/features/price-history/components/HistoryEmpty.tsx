// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Empty } from "@lib/ui/index";
import { useHistory } from "../useHistory";
import text from "./historyText.module.css";
import card from "./HistoryDesktop.module.css";

// No import yet, or the supplier's first list: nothing to compare with (P-12b «Estados»).
export const HistoryEmpty = (): JSX.Element => {
  const open = useHistory().open.value;
  return (
    <div class={`${card.body} ${card.middle}`}>
      {open ? (
        <Empty icon="file-spreadsheet" title={`Primera lista de ${open.supplier}`}>
          <div class={text.quiet}>
            {`${formatThousands(open.productCount)} productos. Todavía no hay una anterior para comparar: cuando llegue la próxima se ve qué cambió.`}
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
