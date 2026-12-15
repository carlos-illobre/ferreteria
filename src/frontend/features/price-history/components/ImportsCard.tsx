// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { Help, Tile } from "@lib/ui/index";
import { SupplierButton } from "@domain/SupplierPicker/SupplierButton";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import text from "./historyText.module.css";
import card from "./HistoryDesktop.module.css";
import styles from "./ImportsCard.module.css";

const Item = ({ each }: { each: PriceImport }): JSX.Element => {
  const history = useHistory();
  const isOn = each.id === history.openId.value;
  return (
    <button
      type="button"
      class={`${styles.item} ${isOn ? styles.isOn : ""}`}
      data-import-open={isOn || undefined}
      aria-pressed={isOn}
      onClick={() => history.pickImport(each.id)}
    >
      <Tile icon="file-spreadsheet" tone="muted" />
      <span class={styles.main}>
        <span class={`${text.row} ${styles.name}`}>{`${each.supplier} · ${each.importedAt}`}</span>
        <span class={text.quieter}>{each.file}</span>
      </span>
      <span class={`${text.quiet} ${text.num}`}>
        {each.averageChange === null ? "primera" : changeText(each.averageChange)}
      </span>
    </button>
  );
};

// Each import of the supplier chosen, newest first (P-12b).
export const ImportsCard = (): JSX.Element => {
  const history = useHistory();
  return (
    <div class={card.card}>
      <div class={card.head}>
        <h2 class={`${text.section} ${card.title}`}>Importaciones</h2>
        <Help title="El historial">
          Cada lista nueva reemplaza a la anterior, pero los precios viejos quedan guardados. Elegí una
          importación para ver qué cambió respecto de la anterior del mismo proveedor.
        </Help>
      </div>
      <div class={`${card.body} ${card.flushTop}`}>
        <SupplierButton
          supplier={history.supplier.value}
          allLabel="Todos los proveedores"
          onOpen={(anchor) => (history.supplierAnchor.value = anchor)}
        />
      </div>
      <div class={`${card.body} ${card.flushTop} ${styles.imps}`}>
        {history.shown.value.map((each) => (
          <Item key={each.id} each={each} />
        ))}
      </div>
    </div>
  );
};
